import { desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { markets } from "../../db/schema";

export type TInsertMarket = {
  streamId: string;
  question: string;
  onChainName: string;
  resolutionCriteria: string;
  resolutionSource: string;
  expiresAt: Date;
  marketId: string;
  marketPda: string;
  signature: string;
};

export const insertMarket = async (market: TInsertMarket) => {
  const result = await db
    .insert(markets)
    .values({
      streamId: market.streamId,
      question: market.question,
      onChainName: market.onChainName,
      resolutionCriteria: market.resolutionCriteria,
      resolutionSource: market.resolutionSource,
      expiresAt: market.expiresAt,
      marketId: market.marketId,
      marketPda: market.marketPda,
      signature: market.signature,
    })
    .onConflictDoNothing({
      target: [markets.marketPda],
    })
    .returning();

  return result[0] ?? null;
};

export const getMarketsByStreamId = async (streamId: string) => {
  const marketsData = await db
    .select()
    .from(markets)
    .where(eq(markets.streamId, streamId))
    .orderBy(desc(markets.createdAt));

  return marketsData;
};

export const getMarketByPda = async (marketPda: string) => {
  const allMarkets = await db
    .select()
    .from(markets)
    .where(eq(markets.marketPda, marketPda))
    .limit(1);

  return allMarkets[0];
};
