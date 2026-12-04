import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { getMarketsByStreamId } from "../../modules/market/market.repository";
import { findStream } from "../../modules/stream/stream.repository";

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
});
