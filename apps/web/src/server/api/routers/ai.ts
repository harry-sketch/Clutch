import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { generateInsights } from "../../agents";

export const aiRouter = createTRPCRouter({
  generateInsights: publicProcedure
    .input(z.object({ streamId: z.string() }))
    .mutation(async ({ input }) => {
      return generateInsights(input.streamId);
    }),
});
