import {
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "@web/server/api/trpc";
import z from "zod";
import { isYoutubeVideoId } from "../../../lib/youtube";
import { roundCheckpoint } from "../../modules/rounds/rounds.logic";
import { getStreamRounds } from "../../modules/rounds/rounds.repository";
import {
	getWebStartStatus,
	startMarketsFromWeb,
} from "../../modules/web-start/stream-start.service";

const youtubeVideoIdSchema = z
	.string()
	.refine(isYoutubeVideoId, "Invalid YouTube video id");

export const roundRouter = createTRPCRouter({
	/**
	 * Automatic rounds of a stream (PHIX_AUTO_ROUNDS_ENABLED), newest first,
	 * each with its markets. `current` is the round whose checkpoint has not
	 * passed yet, if any.
	 */
	getByStream: publicProcedure
		.input(
			z.object({
				platform: z.enum(["youtube", "twitch", "kick"]),
				identifier: z.string().min(1),
				limit: z.number().int().min(1).max(100).default(20),
			}),
		)
		.query(async ({ input }) => {
			const result = await getStreamRounds(
				input.platform,
				input.identifier,
				input.limit,
			);

			if (!result) return { current: null, rounds: [] };

			const now = Date.now();

			const rounds = result.rounds.map((round) => {
				const checkpointAt = roundCheckpoint(round);

				return {
					...round,
					checkpointAt,
					markets: result.roundMarkets.filter(
						(market) => market.roundId === round.id,
					),
				};
			});

			const [latest] = rounds;

			return {
				current: latest && latest.checkpointAt.getTime() > now ? latest : null,
				rounds,
			};
		}),

	/**
	 * "Start markets" from the website (signed-in users only): creates round 1
	 * of checkpoint markets on a live YouTube stream in the background, or
	 * reports why it can't. Idempotent: a stream with a current round or open
	 * markets gets nothing new. Poll `getByStream` / `webStatus` afterwards.
	 */
	start: protectedProcedure
		.input(z.object({ videoId: youtubeVideoIdSchema }))
		.mutation(({ ctx, input }) =>
			startMarketsFromWeb({ userId: ctx.userId, videoId: input.videoId }),
		),

	/** Round-creation progress of a YouTube stream, for the stream page. */
	webStatus: publicProcedure
		.input(z.object({ videoId: youtubeVideoIdSchema }))
		.query(({ input }) => getWebStartStatus(input.videoId)),
});
