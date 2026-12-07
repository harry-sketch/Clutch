import { TRPCError } from "@trpc/server";
import type { TConfirmTradeInput } from "../../api/routers/trade";
import { getExecutedClaimDetails } from "../../solana/claim";
import { confirmTradeTransaction } from "../../solana/trade";
import { getMarketById } from "../market/market.repository";
import { createClaim, getClaimBySignature } from "./claim.repository";

type TConfirmClaimInput = TConfirmTradeInput & {
	marketId: string;
};

type TRecoverClaimInput = Pick<
	TConfirmClaimInput,
	"marketId" | "signature" | "walletAddress"
>;

export const recoverClaim = async (input: TRecoverClaimInput) => {
	const { marketId, signature, walletAddress } = input;

	const market = await getMarketById(marketId);

	if (!market) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Market not found",
		});
	}

	if (market.status !== "resolved") {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Market is not resolved",
		});
	}

	const existing = await getClaimBySignature(signature);

	if (existing) {
		if (
			existing.walletAddress !== walletAddress ||
			existing.marketId !== marketId
		) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "Claim transaction mismatch",
			});
		}

		return existing;
	}

	const details = await getExecutedClaimDetails(
		signature,
		walletAddress,
		market.marketPda,
	);

	const claim = await createClaim({
		marketId: market.id,
		walletAddress: details.walletAddress,
		signature: details.signature,
		side: details.side,
		amountClaimed: details.amountClaimed,
		winningTokensBurned: details.winningTokensBurned,
		executedAt: details.executedAt,
	});

	if (
		!claim ||
		claim.walletAddress !== walletAddress ||
		claim.marketId !== marketId
	) {
		throw new Error("Failed to persist claim");
	}

	return claim;
};

export const confirmClaim = async (input: TConfirmClaimInput) => {
	await confirmTradeTransaction(input);

	return recoverClaim(input);
};
