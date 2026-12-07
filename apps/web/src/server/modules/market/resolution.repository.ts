import { and, eq } from "drizzle-orm";
import type { TResolution } from "../../agents/schemas";
import { db } from "../../db";
import { marketResolutions } from "../../db/schema";

export const getMarketResolution = async (marketId: string) => {
	const [result] = await db
		.select()
		.from(marketResolutions)
		.where(eq(marketResolutions.marketId, marketId))
		.limit(1);

	return result ?? null;
};

export const createMarketResolution = async (
	marketId: string,
	resolution: TResolution,
) => {
	const [result] = await db
		.insert(marketResolutions)
		.values({
			marketId,
			...resolution,
			status: "pending",
		})
		.onConflictDoNothing({
			target: [marketResolutions.marketId],
		})
		.returning();

	return result ?? getMarketResolution(marketId);
};

export const approveMarketResolution = async (
	marketId: string,
	outcome: "YES" | "NO" | "INVALID",
	reason: string,
	approvedBy: string,
) => {
	const [result] = await db
		.update(marketResolutions)
		.set({
			approvedOutcome: outcome,
			approvalReason: reason,
			approvedBy,
			approvedAt: new Date(),
			status: "approved",
			updatedAt: new Date(),
		})
		.where(
			and(
				eq(marketResolutions.marketId, marketId),
				eq(marketResolutions.status, "pending"),
			),
		)
		.returning();

	return result ?? null;
};

export const autoApproveMarketResolution = async (
	marketId: string,
	outcome: "YES" | "NO",
	reason: string,
) => {
	const now = new Date();

	const [result] = await db
		.update(marketResolutions)
		.set({
			approvedOutcome: outcome,
			approvalReason: reason,
			approvedBy: "SYSTEM",
			approvedAt: now,
			status: "approved",
			updatedAt: now,
		})
		.where(
			and(
				eq(marketResolutions.marketId, marketId),
				eq(marketResolutions.status, "pending"),
				eq(marketResolutions.outcome, outcome),
			),
		)
		.returning();

	return result ?? null;
};
