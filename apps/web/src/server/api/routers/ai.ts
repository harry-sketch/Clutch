import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "@web/server/api/trpc";
import { generateInsights } from "../../agents";
import { findStream } from "../../modules/stream/stream.repository";
import { streamKeySchema } from "./market";

export const aiRouter = createTRPCRouter({
  generateInsights: protectedProcedure
    .input(streamKeySchema)
    .mutation(async ({ input }) => {
      const stream = await findStream(input.platform, input.identifier);

      if (!stream) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message:
            "No chat has been captured for this stream yet. Wait for chat activity and try again.",
        });
      }

      return generateInsights(stream.id);
    }),
});
