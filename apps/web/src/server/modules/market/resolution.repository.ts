import { eq } from "drizzle-orm";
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
