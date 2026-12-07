import z from "zod";
import { generateMarketResolution } from "../../modules/market/resolution.service";
import { createTRPCRouter, publicProcedure } from "../trpc";

export const resolutionRouter = createTRPCRouter({
  generate: publicProcedure
    .input(z.object({ marketId: z.string().uuid() }))
    .mutation(async ({ input }) => {
      return await generateMarketResolution(input.marketId);
    }),
});
