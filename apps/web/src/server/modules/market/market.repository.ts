import type { TPeriod } from "@phix/shared";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "../../db";
import { marketPriceHistory, markets } from "../../db/schema";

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

export const saveMarketPriceSnapshot = async ({
  marketId,
  noPrice,
  yesPrice,
}: {
  marketId: string;
  yesPrice: number;
  noPrice: number;
}) => {
  if (
    !Number.isFinite(noPrice) ||
    !Number.isFinite(yesPrice) ||
    noPrice < 0 ||
    noPrice > 1 ||
    yesPrice < 0 ||
    yesPrice > 1 ||
    Math.abs(yesPrice + noPrice - 1) > 1e-6
  ) {
    throw new Error("Invalid market price");
  }

  return db.transaction(
    async (tx) => {
      const [market] = await tx
        .select({ id: markets.id })
        .from(markets)
        .where(eq(markets.id, marketId))
        .for("update");

      if (!market) {
        throw new Error("market not found");
      }
      const [latestSnapshpt] = await tx
        .select()
        .from(marketPriceHistory)
        .where(eq(marketPriceHistory.marketId, market.id))
        .orderBy(desc(marketPriceHistory.recordedAt))
        .limit(1);

      const now = new Date();

      if (
        latestSnapshpt &&
        now.getTime() - latestSnapshpt.recordedAt.getTime() < 30000
      ) {
        return null;
      }

      const [snapshot] = await tx
        .insert(marketPriceHistory)
        .values({ marketId, noPrice, yesPrice, recordedAt: now })
        .returning();

      return snapshot;
    },
    { isolationLevel: "read committed" },
  );
};

export const getMarketPriceHistory = async ({
  marketId,
  period,
  expiresAt,
}: {
  marketId: string;
  period: TPeriod;
  expiresAt: Date;
}) => {
  const durations = {
    "5M": 5 * 60 * 1000,
    "15M": 15 * 60 * 1000,
    "1H": 60 * 60 * 1000,
  };

  const refernceTime = Math.min(Date.now(), expiresAt.getTime());

  const cutOff =
    period === "ALL" ? null : new Date(refernceTime - durations[period]);

  const results = await db
    .select()
    .from(marketPriceHistory)
    .where(
      and(
        eq(marketPriceHistory.marketId, marketId),
        lte(marketPriceHistory.recordedAt, new Date(refernceTime)),
        cutOff ? gte(marketPriceHistory.recordedAt, cutOff) : undefined,
      ),
    )
    .orderBy(asc(marketPriceHistory.recordedAt));

  return results;
};
