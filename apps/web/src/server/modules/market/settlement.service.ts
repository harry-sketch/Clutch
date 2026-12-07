import { TRPCError } from "@trpc/server";
import { resolveMarketOnChain } from "../../solana/market";
import { getMarketById, markMarketAsResolved } from "./market.repository";
import { getMarketResolution } from "./resolution.repository";

export const settleMarket = async (marketId: string) => {
	const market = await getMarketById(marketId);

	if (!market) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Market not found",
		});
	}

	const resolution = await getMarketResolution(marketId);

	if (resolution?.status !== "approved") {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Market resolution is not approved",
		});
	}

	const outcome = resolution.approvedOutcome;

	if (outcome !== "YES" && outcome !== "NO") {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Invalid settlement outcome",
		});
	}

	const dbOutcome = outcome === "YES" ? "yes" : "no";

	if (market.status === "resolved") {
		if (market.outcome !== dbOutcome) {
			throw new Error("Market outcome mismatch");
		}

		return market;
	}

	if (market.expiresAt.getTime() > Date.now()) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Market has not expired yet",
		});
	}

	const settlement = await resolveMarketOnChain(market.marketPda, outcome);

	const result = await markMarketAsResolved(
		marketId,
		dbOutcome,
		settlement.signature,
	);

	if (!result) {
		const existing = await getMarketById(marketId);

		if (existing?.status === "resolved" && existing.outcome === dbOutcome) {
			return existing;
		}

		throw new Error("Failed to persist market settlement");
	}

	return result;
};
