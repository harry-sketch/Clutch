import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { generateInsights } from "../../agents";
import { getStreamInsights } from "../../modules/insights/stream-insights.repository";
import { findStream } from "../../modules/stream/stream.repository";
import { streamKeySchema } from "./market";

export const aiRouter = createTRPCRouter({
	generateInsights: publicProcedure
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

	getStreamInsights: publicProcedure
		.input(
			z.object({
				streamId: z.string(),
			}),
		)
		.query(async ({ input }) => {
			return getStreamInsights({ streamId: input.streamId });
		}),
});
