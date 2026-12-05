import { i80f48ToNumber, priceFromReserves } from "@pm-amm/sdk/math";
import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { getMarketsByStreamId } from "../../modules/market/market.repository";
import { findStream } from "../../modules/stream/stream.repository";
import { getMarket } from "../../solana/market";

export const streamKeySchema = z.object({
  platform: z.enum(["youtube", "twitch", "kick"]),
  identifier: z.string().min(1),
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

      return {
        yesPrice,
        noPrice: yesPrice === null ? null : 1 - yesPrice,
        probability: yesPrice === null ? null : yesPrice * 100,
        endTs,
        resolved: market.resolved,
        winningSide: market.winningSide,
      };
    }),
});
