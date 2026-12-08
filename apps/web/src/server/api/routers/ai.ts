import { TRPCError } from "@trpc/server";
import {
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "@web/server/api/trpc";
import z from "zod";
import { autoGenerateInsights, generateInsights } from "../../agents";
import { getMarketAnalysis } from "../../modules/assistant/assistant.repository";
import { analyzeMarket } from "../../modules/assistant/assistant.service";
import { getStreamInsights } from "../../modules/insights/stream-insights.repository";
import { findStream } from "../../modules/stream/stream.repository";
import { streamKeySchema } from "./market";

export const aiRouter = createTRPCRouter({
	analyzeMarket: protectedProcedure
		.input(z.object({ marketId: z.string().uuid() }))
		.mutation(async ({ input }) => {
			return analyzeMarket(input.marketId);
		}),

	getMarketAnalysis: publicProcedure
		.input(z.object({ marketId: z.string().uuid() }))
		.query(async ({ input }) => {
			return getMarketAnalysis(input.marketId);
		}),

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
