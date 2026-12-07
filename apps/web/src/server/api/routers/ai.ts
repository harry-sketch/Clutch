import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import { autoGenerateInsights, generateInsights } from "../../agents";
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

	autoGenerateInsights: publicProcedure
		.input(
			z.object({
				platform: z.enum(["youtube", "twitch", "kick"]),
				identifier: z.string().min(1),
			}),
		)
		.mutation(async ({ input }) => {
			const stream = await findStream(input.platform, input.identifier);

			if (!stream) return null;

			return autoGenerateInsights(stream.id);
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

	getStreamInsightsByKey: publicProcedure
		.input(
			z.object({
				platform: z.enum(["youtube", "twitch", "kick"]),
				identifier: z.string().min(1),
			}),
		)
		.query(async ({ input }) => {
			const stream = await findStream(input.platform, input.identifier);

			if (!stream) return null;

			const insights = await getStreamInsights({
				streamId: stream.id,
			});

			return insights?.analysis ?? null;
		}),
});
