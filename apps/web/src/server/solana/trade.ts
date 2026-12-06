import { BorshInstructionCoder } from "@coral-xyz/anchor";
import {
	ASSOCIATED_TOKEN_PROGRAM_ID,
	createAssociatedTokenAccountIdempotentInstruction,
	getAccount,
	getAssociatedTokenAddressSync,
	TOKEN_PROGRAM_ID,
	TokenAccountNotFoundError,
} from "@solana/spl-token";
import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";

import type { TConfirmTradeInput, TradeInput } from "../api/routers/trade";
import { pmAmmClient } from "./client";
import { connection } from "./connection";
import { MOCK_USDC_MINT, PROGRAM_ID } from "./constants";
import { quoteSwap } from "./pm-amm-helpers";

export const prepareTradeTransaction = async ({
	tradeInput,
}: {
	tradeInput: TradeInput;
}) => {
	const signer = new PublicKey(tradeInput.walletAddress);
	const market = new PublicKey(tradeInput.marketPda);

	if (!Number.isFinite(tradeInput.amount) || tradeInput.amount <= 0) {
		throw new Error("Invalid trade amount");
	}

	const marketAccount = await pmAmmClient.fetchMarket(market);

	if (!marketAccount) {
		throw new Error("Market not found");
	}

	if (marketAccount.resolved) {
		throw new Error("Market already resolved");
	}

	if (marketAccount.endTs.toNumber() <= Math.floor(Date.now() / 1000)) {
		throw new Error("Market expired");
	}

	if (!marketAccount.collateralMint.equals(MOCK_USDC_MINT)) {
		throw new Error("Invalid collateral mint");
	}

	const amountIn = Math.round(tradeInput.amount * 1_000_000);

	if (!Number.isSafeInteger(amountIn) || amountIn <= 0) {
		throw new Error("Invalid trade amount");
	}

	const yesMint = pmAmmClient.yesMint(market);
	const noMint = pmAmmClient.noMint(market);

	const yesAta = getAssociatedTokenAddressSync(yesMint, signer);
	const noAta = getAssociatedTokenAddressSync(noMint, signer);

	const isSell =
		tradeInput.direction === "yesToUsdc" || tradeInput.direction === "noToUsdc";

	if (isSell) {
		const sourceAta = tradeInput.direction === "yesToUsdc" ? yesAta : noAta;

		try {
			const tokenAccount = await getAccount(connection, sourceAta, "confirmed");

			if (tokenAccount.amount < BigInt(amountIn)) {
				throw new Error("Insufficient token balance");
			}
		} catch (error) {
			if (error instanceof TokenAccountNotFoundError) {
				throw new Error("No tokens available to sell");
			}

			throw error;
		}
	}

	const quote = quoteSwap(marketAccount, tradeInput.direction, amountIn);

	if (quote.out <= 0) {
		throw new Error("Invalid trade quote");
	}

	const minOutput = Math.floor(quote.out * 0.99);

	if (minOutput <= 0) {
		throw new Error("Invalid minimum output");
	}

	const createYesAtaIx = createAssociatedTokenAccountIdempotentInstruction(
		signer,
		yesAta,
		signer,
		yesMint,
	);

	const createNoAtaIx = createAssociatedTokenAccountIdempotentInstruction(
		signer,
		noAta,
		signer,
		noMint,
	);

	const swapIx = await pmAmmClient.ix.swap({
		signer,
		amountIn,
		direction: tradeInput.direction,
		market,
		minOutput,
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
		createYesAtaIx,
		createNoAtaIx,
		swapIx,
	);

	const serializedTransaction = transaction
		.serialize({
			requireAllSignatures: false,
			verifySignatures: false,
		})
		.toString("base64");

	return {
		transaction: serializedTransaction,
		blockhash,
		lastValidBlockHeight,
	};
};

export const confirmTradeTransaction = async ({
	blockhash,
	lastValidBlockHeight,
	signature,
}: TConfirmTradeInput) => {
	const confirmation = await connection.confirmTransaction(
		{
			blockhash,
			lastValidBlockHeight,
			signature,
		},
		"confirmed",
	);

	if (confirmation.value.err) {
		throw new Error(
			`Transaction failed: ${JSON.stringify(confirmation.value.err)}`,
		);
	}

	return {
		signature,
		confirmed: true,
	};
};

const getTradeDirection = (
	direction: unknown,
): {
	side: "YES" | "NO";
	type: "BUY" | "SELL";
} => {
	if (!direction || typeof direction !== "object") {
		throw new Error("Invalid swap direction");
	}

	if ("usdcToYes" in direction) {
		return { side: "YES", type: "BUY" };
	}

	if ("usdcToNo" in direction) {
		return { side: "NO", type: "BUY" };
	}

	if ("yesToUsdc" in direction) {
		return { side: "YES", type: "SELL" };
	}

	if ("noToUsdc" in direction) {
		return { side: "NO", type: "SELL" };
	}

	throw new Error("Unsupported swap direction");
};

export const getExecutedTradeDetails = async (
	signature: string,
	walletAddress: string,
) => {
	const txns = await connection.getParsedTransaction(signature, {
		commitment: "confirmed",
		maxSupportedTransactionVersion: 0,
	});

	if (!txns) {
		throw new Error("Transaction not found");
	}

	const meta = txns.meta;

	if (!meta) {
		throw new Error("Transaction metadata not found");
	}

	if (meta.err) {
		throw new Error(`Transaction failed: ${JSON.stringify(meta.err)}`);
	}

	const { accountKeys, instructions } = txns.transaction.message;

	// 1. Verify transaction signer

	const isValidSigner = accountKeys.some(
		(account) => account.pubkey.toBase58() === walletAddress && account.signer,
	);

	if (!isValidSigner) {
		throw new Error("Invalid transaction signer");
	}

	// 2. Decode pm-AMM swap instruction

	const instructionCoder = new BorshInstructionCoder(pmAmmClient.program.idl);

	const pmAmmInstructions = instructions.filter(
		(instruction) => instruction.programId.toBase58() === PROGRAM_ID.toString(),
	);

	if (pmAmmInstructions.length === 0) {
		throw new Error("Invalid pm-AMM transaction");
	}

	const swapInstructions = pmAmmInstructions.flatMap((instruction) => {
		if (!("data" in instruction)) return [];

		const decoded = instructionCoder.decode(instruction.data, "base58");

		return decoded?.name === "swap" ? [{ instruction, decoded }] : [];
	});

	if (swapInstructions.length === 0) {
		throw new Error("Swap instruction not found");
	}

	if (swapInstructions.length !== 1 || pmAmmInstructions.length !== 1) {
		throw new Error("Multiple pm-AMM instructions are not supported");
	}

	const swap = swapInstructions[0];

	if (!swap) {
		throw new Error("Invalid swap instruction");
	}

	// Reject unrelated instructions that could affect balances

	for (const instruction of instructions) {
		const programId = instruction.programId;

		if (
			programId.toBase58() === PROGRAM_ID.toString() ||
			programId.equals(ComputeBudgetProgram.programId)
		) {
			continue;
		}

		if (
			programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID) &&
			"parsed" in instruction
		) {
			const parsed: unknown = instruction.parsed;

			if (
				parsed &&
				typeof parsed === "object" &&
				"type" in parsed &&
				(parsed.type === "create" || parsed.type === "createIdempotent")
			) {
				continue;
			}
		}

		throw new Error("Unsupported transaction instruction");
	}

	// 3. Extract trade direction and input amount

	const data = swap.decoded.data;

	if (
		!data ||
		typeof data !== "object" ||
		!("direction" in data) ||
		!("amountIn" in data)
	) {
		throw new Error("Invalid swap instruction data");
	}

	const { side, type } = getTradeDirection(data.direction);

	const amountIn = BigInt(String(data.amountIn));

	if (amountIn <= 0n) {
		throw new Error("Invalid executed trade input amount");
	}

	// 4. Extract accounts using SDK IDL

	const swapIdl = pmAmmClient.program.idl.instructions.find(
		(instruction) => instruction.name === "swap",
	);

	if (!swapIdl) {
		throw new Error("Swap instruction definition not found");
	}

	const swapAccountNames = swapIdl.accounts.map((account) => account.name);

	if (swapAccountNames.length !== swap.instruction.accounts.length) {
		throw new Error("Invalid swap accounts");
	}

	const getSwapAccount = (name: (typeof swapAccountNames)[number]) => {
		const index = swapAccountNames.indexOf(name);
		const account = swap.instruction.accounts[index];

		if (!account) {
			throw new Error(`Swap account not found: ${name}`);
		}

		return account;
	};

	const signer = getSwapAccount("signer");
	const market = getSwapAccount("market");

	const collateralMint = getSwapAccount("collateralMint");
	const yesMint = getSwapAccount("yesMint");
	const noMint = getSwapAccount("noMint");

	const userCollateral = getSwapAccount("userCollateral");
	const userYes = getSwapAccount("userYes");
	const userNo = getSwapAccount("userNo");

	const daoUsdc = getSwapAccount("daoUsdc");
	const creatorUsdc = getSwapAccount("creatorUsdc");

	const tokenProgram = getSwapAccount("tokenProgram");

	// 5. Verify swap signer and market

	if (signer.toBase58() !== walletAddress) {
		throw new Error("Invalid swap signer");
	}

	if (!tokenProgram.equals(TOKEN_PROGRAM_ID)) {
		throw new Error("Invalid token program");
	}

	if (!collateralMint.equals(MOCK_USDC_MINT)) {
		throw new Error("Invalid collateral mint");
	}

	const marketAccount = await pmAmmClient.fetchMarket(market);

	if (!marketAccount) {
		throw new Error("Market not found");
	}

	if (!marketAccount.collateralMint.equals(collateralMint)) {
		throw new Error("Market collateral mint mismatch");
	}

	if (
		!yesMint.equals(pmAmmClient.yesMint(market)) ||
		!noMint.equals(pmAmmClient.noMint(market))
	) {
		throw new Error("Invalid outcome token mints");
	}

	// Verify user associated token accounts

	if (
		!userCollateral.equals(
			getAssociatedTokenAddressSync(collateralMint, signer),
		) ||
		!userYes.equals(getAssociatedTokenAddressSync(yesMint, signer)) ||
		!userNo.equals(getAssociatedTokenAddressSync(noMint, signer))
	) {
		throw new Error("Invalid user token accounts");
	}

	// 6. Helper to calculate actual token balance changes

	const preTokenBalances = meta.preTokenBalances;
	const postTokenBalances = meta.postTokenBalances;

	if (!preTokenBalances || !postTokenBalances) {
		throw new Error("Token balance metadata not found");
	}

	const getTokenBalanceChange = (
		address: PublicKey,
		expectedMint: PublicKey,
	) => {
		const accountIndex = accountKeys.findIndex((account) =>
			account.pubkey.equals(address),
		);

		if (accountIndex === -1) {
			throw new Error("Token account index not found");
		}

		const pre = preTokenBalances.find(
			(balance) => balance.accountIndex === accountIndex,
		);

		const post = postTokenBalances.find(
			(balance) => balance.accountIndex === accountIndex,
		);

		if (!post) {
			throw new Error("Post transaction token balance not found");
		}

		const mint = expectedMint.toBase58();

		if (post.mint !== mint || (pre && pre.mint !== mint)) {
			throw new Error("Token balance mint mismatch");
		}

		const preAmount = BigInt(pre?.uiTokenAmount.amount ?? "0");

		const postAmount = BigInt(post.uiTokenAmount.amount);

		return postAmount - preAmount;
	};

	// 7. Calculate actual executed amounts

	const collateralChange = getTokenBalanceChange(
		userCollateral,
		collateralMint,
	);

	const outcomeChange = getTokenBalanceChange(
		side === "YES" ? userYes : userNo,
		side === "YES" ? yesMint : noMint,
	);

	const actualAmountIn = type === "BUY" ? -collateralChange : -outcomeChange;

	const amountOut = type === "BUY" ? outcomeChange : collateralChange;

	if (actualAmountIn !== amountIn) {
		throw new Error("Executed input amount mismatch");
	}

	if (amountOut <= 0n) {
		throw new Error("Invalid executed output amount");
	}

	// 8. Calculate actual trading fee
	// DAO fee + creator fee

	const feeAccounts = new Map<string, PublicKey>();

	for (const account of [daoUsdc, creatorUsdc]) {
		if (
			account.equals(userCollateral) ||
			account.equals(getSwapAccount("vault"))
		) {
			throw new Error("Unsupported overlapping fee account");
		}

		feeAccounts.set(account.toBase58(), account);
	}

	let fee = 0n;

	for (const account of feeAccounts.values()) {
		const balanceChange = getTokenBalanceChange(account, collateralMint);

		if (balanceChange < 0n) {
			throw new Error("Invalid fee account balance change");
		}

		fee += balanceChange;
	}

	// 9. Extract transaction execution timestamp

	if (txns.blockTime == null) {
		throw new Error("Transaction execution time not found");
	}

	const executedAt = new Date(txns.blockTime * 1000);

	// 10. Return verified trade details

	return {
		signature,
		walletAddress: signer.toBase58(),
		marketPda: market.toBase58(),
		side,
		type,
		amountIn,
		amountOut,
		fee,
		executedAt,
	};
};
