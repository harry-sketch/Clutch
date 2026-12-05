import type { TStatus } from "@phix/shared";
import { i80f48ToNumber, poolValue, priceFromReserves } from "@pm-amm/sdk/math";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import {
  getMarketByPda,
  getMarketPriceHistory,
  getMarketsByStreamId,
  saveMarketPriceSnapshot,
} from "../../modules/market/market.repository";
import { findStream } from "../../modules/stream/stream.repository";
import { getMarket } from "../../solana/market";
import { getTradeQuote } from "../../solana/quote";

export const streamKeySchema = z.object({
  platform: z.enum(["youtube", "twitch", "kick"]),
  identifier: z.string().min(1),
});

export const quoteSchema = z.object({
  marketPda: z.string().min(1),
  side: z.enum(["yes", "no"]),
  tradeType: z.enum(["buy", "sell"]),
  amount: z.number(),
});

export const marketRouter = createTRPCRouter({
  getByStream: publicProcedure
    .input(streamKeySchema)
    .query(async ({ input }) => {
      const stream = await findStream(input.platform, input.identifier);

      if (!stream) return [];

      return await getMarketsByStreamId(stream.id);
    }),

  getOnChainMarket: publicProcedure
    .input(z.object({ marketPda: z.string() }))
    .query(async ({ input }) => {
      const market = await getMarket(input.marketPda);

      if (!market) return null;

      const now = Math.floor(Date.now() / 1000);

      const endTs = market.endTs.toNumber();

      const lastAccrualTs = market.lastAccrualTs.toNumber();

      const lZero = i80f48ToNumber(market.lZero);

      const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));

      const lLast = lZero * Math.sqrt(Math.max(endTs - lastAccrualTs, 1));

      const reserveYes = i80f48ToNumber(market.reserveYes) * (lEff / lLast);

      const reserveNo = i80f48ToNumber(market.reserveNo) * (lEff / lLast);

      const isActive = !market.resolved && endTs > now;

      const yesPrice =
        isActive && lEff > 0
          ? priceFromReserves(reserveYes, reserveNo, lEff)
          : null;

      const noPrice = yesPrice === null ? null : 1 - yesPrice;

      if (
        isActive &&
        yesPrice !== null &&
        noPrice !== null &&
        Number.isFinite(yesPrice) &&
        Number.isFinite(noPrice)
      ) {
        try {
          const dbMarket = await getMarketByPda(input.marketPda);

          if (
            dbMarket?.status === "active" &&
            dbMarket.expiresAt.getTime() >= Date.now()
          ) {
            await saveMarketPriceSnapshot({
              marketId: dbMarket.id,
              noPrice,
              yesPrice,
            });
          }
        } catch (error) {
          console.error("Failed to save market price snapshot:", error);
        }
      }

      const status: TStatus = market.resolved
        ? "resolved"
        : isActive
          ? "active"
          : "expired";

      const rawLiquidity =
        isActive &&
        yesPrice !== null &&
        yesPrice > 0 &&
        yesPrice < 1 &&
        Number.isFinite(lEff)
          ? poolValue(yesPrice, lEff)
          : null;

      const liquidity =
        rawLiquidity !== null && Number.isFinite(rawLiquidity)
          ? rawLiquidity / 1_000_000
          : null;

      return {
        yesPrice,
        noPrice,
        probability: yesPrice === null ? null : yesPrice * 100,
        endTs,
        resolved: market.resolved,
        winningSide: market.winningSide,
        liquidity,
        volume: null,
        status,
      };
    }),

  getPriceHistory: publicProcedure
    .input(
      z.object({
        marketPda: z.string(),
        period: z.enum(["5M", "15M", "1H", "ALL"]),
      }),
    )
    .query(async ({ input }) => {
      const { marketPda, period } = input;

      const market = await getMarketByPda(marketPda);

      if (!market) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Market not found" });
      }

      const historicalMarketData = await getMarketPriceHistory({
        marketId: market.id,
        period,
        expiresAt: market.expiresAt,
      });

      return historicalMarketData;
    }),

  getTradeQuote: publicProcedure.input(quoteSchema).query(async ({ input }) => {
    return await getTradeQuote({
      amount: input.amount,
      marketPda: input.marketPda,
      side: input.side,
      tradeType: input.tradeType,
    });
  }),
});
