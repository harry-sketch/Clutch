import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "@web/server/api/trpc";
import z from "zod";
import {
	getInResolutionMarkets,
	getLiveMarkets,
	getMarketByPda,
	getMarketPriceHistory,
	getMarketsByStreamId,
	getPastMarkets,
	saveMarketPriceSnapshot,
} from "../../modules/market/market.repository";
import { getMarketResolution } from "../../modules/market/resolution.repository";
import { estimateResultDueAt } from "../../modules/market/result-timing";
import { findStream } from "../../modules/stream/stream.repository";
import { getOnChainMarketData } from "../../solana/market-data";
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

	getLive: publicProcedure.query(async () => {
		return await getLiveMarkets();
	}),

	/**
	 * Markets whose trading has closed but that are not resolved yet, for the
	 * home page's "In resolution" section. DB-only (no on-chain reads).
	 *
	 * Ordered so the next results to land come first: markets still on
	 * schedule by soonest expected result, then markets under review or past
	 * their expected time, most recently closed first.
	 */
	getInResolution: publicProcedure.query(async () => {
		const now = Date.now();
		const rows = await getInResolutionMarkets();

		const items = rows.map((market) => ({
			...market,
			resultDueAt: estimateResultDueAt(market),
		}));

		const isOnSchedule = (market: (typeof items)[number]) =>
			market.resolution?.outcome !== "NEEDS_REVIEW" &&
			market.resolution?.status !== "rejected" &&
			market.resultDueAt.getTime() > now;

		return items.sort((a, b) => {
			const aOnSchedule = isOnSchedule(a);
			const bOnSchedule = isOnSchedule(b);

			if (aOnSchedule !== bOnSchedule) return aOnSchedule ? -1 : 1;

			return aOnSchedule
				? a.resultDueAt.getTime() - b.resultDueAt.getTime()
				: b.expiresAt.getTime() - a.expiresAt.getTime();
		});
	}),

	/**
	 * Resolved markets, newest first, for the home page's
	 * "Past markets" section. DB-only (no on-chain reads or snapshot writes).
	 */
	getPast: publicProcedure
		.input(
			z
				.object({
					cursor: z
						.object({ expiresAt: z.date(), id: z.string().uuid() })
						.nullish(),
				})
				.optional(),
		)
		.query(async ({ input }) => {
			const { items, nextCursor } = await getPastMarkets({
				cursor: input?.cursor ?? null,
			});

			return {
				items: items.map((market) => ({
					...market,
					resultDueAt: estimateResultDueAt(market),
				})),
				nextCursor,
			};
		}),

	getOnChainMarket: publicProcedure
		.input(z.object({ marketPda: z.string() }))
		.query(async ({ input }) => {
			const market = await getOnChainMarketData(input.marketPda);

			if (!market) return null;

			const dbMarket = await getMarketByPda(input.marketPda);

			if (!dbMarket) return null;

			const { yesPrice, noPrice, status } = market;

			if (
				status === "active" &&
				yesPrice !== null &&
				noPrice !== null &&
				Number.isFinite(yesPrice) &&
				Number.isFinite(noPrice)
			) {
				try {
					if (
						dbMarket.status === "active" &&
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

			// Read-only: lets the UI tell "needs review" / "pending approval"
			// apart from a market that has not been processed yet.
			const resolution = await getMarketResolution(dbMarket.id);

			const resolutionStage = !resolution
				? ("awaiting_resolution" as const)
				: resolution.status === "approved"
					? ("approved" as const)
					: resolution.status === "rejected"
						? ("rejected" as const)
						: resolution.outcome === "NEEDS_REVIEW"
							? ("needs_review" as const)
							: ("recommended" as const);

			return {
				...market,
				id: dbMarket.id,
				outcome: dbMarket.outcome,
				expiresAt: dbMarket.expiresAt,
				resolutionStage,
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
