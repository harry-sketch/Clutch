import { BorshInstructionCoder } from "@anchor-lang/core";
import {
	ASSOCIATED_TOKEN_PROGRAM_ID,
	createAssociatedTokenAccountIdempotentInstruction,
	getAccount,
	getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";
import { TRPCError } from "@trpc/server";
import { pmAmmClient } from "./client";
import { connection } from "./connection";
import { MOCK_USDC_MINT, PROGRAM_ID } from "./constants";

interface IClaimInput {
	walletAddress: string;
	marketPda: string;
}

export const prepareClaimTransaction = async ({
	walletAddress,
	marketPda,
}: IClaimInput) => {
	const signer = new PublicKey(walletAddress);
	const market = new PublicKey(marketPda);

	const marketAccount = await pmAmmClient.fetchMarket(market);

	if (!marketAccount) {
		throw new Error("Market not found");
	}

	if (!marketAccount.resolved) {
		throw new Error("Market is not resolved");
	}

	if (!marketAccount.collateralMint.equals(MOCK_USDC_MINT)) {
		throw new Error("Invalid collateral mint");
	}

	if (marketAccount.winningSide !== 1 && marketAccount.winningSide !== 2) {
		throw new Error("Invalid winning side");
	}

	const yesMint = pmAmmClient.yesMint(market);
	const noMint = pmAmmClient.noMint(market);

	const winningMint = marketAccount.winningSide === 1 ? yesMint : noMint;

	const winningAta = getAssociatedTokenAddressSync(winningMint, signer);

	const winningAccount = await getAccount(connection, winningAta, "confirmed");

	if (winningAccount.amount <= 0n) {
		throw new Error("No winnings available to claim");
	}

	const createAtaInstructions = [MOCK_USDC_MINT, yesMint, noMint].map((mint) =>
		createAssociatedTokenAccountIdempotentInstruction(
			signer,
			getAssociatedTokenAddressSync(mint, signer),
			signer,
			mint,
		),
	);

	const claimIx = await pmAmmClient.ix.claimWinnings({
		signer,
		market,
	});

	const { blockhash, lastValidBlockHeight } =
		await connection.getLatestBlockhash("confirmed");

	const transaction = new Transaction({
		feePayer: signer,
		blockhash,
		lastValidBlockHeight,
	}).add(
		ComputeBudgetProgram.setComputeUnitLimit({
			units: 1_400_000,
		}),
		...createAtaInstructions,
		claimIx,
	);

	return {
		transaction: transaction
			.serialize({
				requireAllSignatures: false,
				verifySignatures: false,
			})
			.toString("base64"),

		blockhash,
		lastValidBlockHeight,
	};
};
export const getExecutedClaimDetails = async (
	signature: string,
	walletAddress: string,
	marketPda: string,
) => {
	const signer = new PublicKey(walletAddress);
	const market = new PublicKey(marketPda);

	const tx = await connection.getParsedTransaction(signature, {
		commitment: "confirmed",
		maxSupportedTransactionVersion: 0,
	});

	if (!tx?.meta) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "CLAIM_TRANSACTION_UNAVAILABLE",
		});
	}

	const meta = tx.meta;

	if (meta.err) {
		const { value } = await connection.getSignatureStatuses([signature], {
			searchTransactionHistory: true,
		});

		const status = value[0];

		if (status?.confirmationStatus === "finalized" && status.err) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "CLAIM_TRANSACTION_FINALIZED_FAILED",
			});
		}

		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "CLAIM_TRANSACTION_FAILED",
		});
	}

	const { accountKeys, instructions } = tx.transaction.message;

	const isValidSigner = accountKeys.some(
		(account) => account.pubkey.equals(signer) && account.signer,
	);

	if (!isValidSigner) {
		throw new Error("Invalid transaction signer");
	}

	const pmAmmInstructions = instructions.filter((instruction) =>
		instruction.programId.equals(PROGRAM_ID),
	);

	const claim = pmAmmInstructions[0];

	if (pmAmmInstructions.length !== 1 || !claim || !("data" in claim)) {
		throw new Error("Invalid claim instruction");
	}

	const coder = new BorshInstructionCoder(pmAmmClient.program.idl);

	const decoded = coder.decode(claim.data, "base58");

	if (decoded?.name.replaceAll("_", "").toLowerCase() !== "claimwinnings") {
		throw new Error("Claim winnings instruction not found");
	}

	const expectedInstruction = await pmAmmClient.ix.claimWinnings({
		signer,
		market,
	});

	if (
		claim.accounts.length !== expectedInstruction.keys.length ||
		expectedInstruction.keys.some(
			(key, index) => !claim.accounts[index]?.equals(key.pubkey),
		)
	) {
		throw new Error("Invalid claim instruction accounts");
	}

	for (const instruction of instructions) {
		if (
			instruction.programId.equals(PROGRAM_ID) ||
			instruction.programId.equals(ComputeBudgetProgram.programId)
		) {
			continue;
		}

		if (
			instruction.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID) &&
			"parsed" in instruction &&
			["create", "createIdempotent"].includes(instruction.parsed?.type)
		) {
			continue;
		}

		throw new Error("Unsupported transaction instruction");
	}

	const marketAccount = await pmAmmClient.fetchMarket(market);

	if (
		!marketAccount?.resolved ||
		!marketAccount.collateralMint.equals(MOCK_USDC_MINT)
	) {
		throw new Error("Invalid resolved market");
	}

	if (marketAccount.winningSide !== 1 && marketAccount.winningSide !== 2) {
		throw new Error("Invalid winning side");
	}

	const side: "YES" | "NO" = marketAccount.winningSide === 1 ? "YES" : "NO";

	const winningMint =
		side === "YES" ? pmAmmClient.yesMint(market) : pmAmmClient.noMint(market);

	const { preTokenBalances, postTokenBalances } = meta;

	if (!preTokenBalances || !postTokenBalances) {
		throw new Error("Token balance metadata not found");
	}

	const getBalanceChange = (mint: PublicKey, allowClosedAccount = false) => {
		const ata = getAssociatedTokenAddressSync(mint, signer);

		const accountIndex = accountKeys.findIndex((account) =>
			account.pubkey.equals(ata),
		);

		if (accountIndex === -1) {
			throw new Error("Token account not found");
		}

		const pre = preTokenBalances.find(
			(balance) => balance.accountIndex === accountIndex,
		);

		const post = postTokenBalances.find(
			(balance) => balance.accountIndex === accountIndex,
		);

		if (
			(pre && pre.mint !== mint.toBase58()) ||
			(post && post.mint !== mint.toBase58())
		) {
			throw new Error("Token mint mismatch");
		}

		if (!post) {
			const preLamports = meta.preBalances[accountIndex];
			const postLamports = meta.postBalances[accountIndex];

			const isClosed =
				preLamports !== undefined && preLamports > 0 && postLamports === 0;

			if (!allowClosedAccount || !pre || !isClosed) {
				throw new Error(
					`Post transaction balance not found for mint: ${mint.toBase58()}`,
				);
			}
		}

		const preAmount = BigInt(pre?.uiTokenAmount.amount ?? "0");

		const postAmount = BigInt(post?.uiTokenAmount.amount ?? "0");

		return postAmount - preAmount;
	};

	const amountClaimed = getBalanceChange(MOCK_USDC_MINT);

	const winningTokensBurned = -getBalanceChange(winningMint, true);

	if (
		amountClaimed <= 0n ||
		winningTokensBurned <= 0n ||
		amountClaimed !== winningTokensBurned
	) {
		throw new Error("Invalid claim payout");
	}

	if (tx.blockTime == null) {
		throw new Error("Transaction execution time not found");
	}

	return {
		signature,
		walletAddress: signer.toBase58(),
		marketPda: market.toBase58(),
		side,
		amountClaimed,
		winningTokensBurned,
		executedAt: new Date(tx.blockTime * 1000),
	};
};
