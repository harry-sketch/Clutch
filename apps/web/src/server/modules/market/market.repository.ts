import type { TPeriod } from "@phix/shared";
import {
	and,
	asc,
	desc,
	eq,
	gt,
	gte,
	inArray,
	isNull,
	lt,
	lte,
	ne,
	or,
} from "drizzle-orm";
import { db } from "../../db";
import {
	marketPriceHistory,
	marketResolutions,
	markets,
	streams,
} from "../../db/schema";

export type TInsertMarket = {
	streamId: string;
	question: string;
	onChainName: string;
	resolutionCriteria: string;
	resolutionSource: string;
	expiresAt: Date;
	marketId: string;
	marketPda: string;
	signature: string;
	marketType?: "legacy" | "visual_checkpoint" | "viewer_count";
	observeAt?: Date | null;
	baselineViewers?: number | null;
	targetViewers?: number | null;
	roundId?: string | null;
};

export const RESOLUTION_GRACE_PERIOD_MS = 60_000;

export const insertMarket = async (market: TInsertMarket) => {
	const result = await db
		.insert(markets)
		.values({
			streamId: market.streamId,
			question: market.question,
			onChainName: market.onChainName,
			resolutionCriteria: market.resolutionCriteria,
			resolutionSource: market.resolutionSource,
			expiresAt: market.expiresAt,
			marketId: market.marketId,
			marketPda: market.marketPda,
			signature: market.signature,
			marketType: market.marketType ?? "legacy",
			observeAt: market.observeAt ?? null,
			baselineViewers: market.baselineViewers ?? null,
			targetViewers: market.targetViewers ?? null,
			roundId: market.roundId ?? null,
		})
		.onConflictDoNothing({
			target: [markets.marketPda],
		})
		.returning();

	return result[0] ?? null;
};

export const getMarketsByStreamId = async (streamId: string) => {
	const marketsData = await db
		.select()
		.from(markets)
		.where(eq(markets.streamId, streamId))
		.orderBy(desc(markets.createdAt));

	return marketsData;
};

export const LIVE_MARKETS_LIMIT = 100;

/**
 * Markets that are currently open for trading across all streams.
 * A market's DB status stays `active` after expiry until it is resolved,
 * so the `expiresAt > now` check is what makes it "live".
 * Ordered soonest-expiring first.
 */
export const getLiveMarkets = async (limit = LIVE_MARKETS_LIMIT) => {
	return db
		.select({
			id: markets.id,
			streamId: markets.streamId,
			question: markets.question,
			marketPda: markets.marketPda,
			resolutionCriteria: markets.resolutionCriteria,
			resolutionSource: markets.resolutionSource,
			status: markets.status,
			outcome: markets.outcome,
			expiresAt: markets.expiresAt,
			stream: {
				platform: streams.platform,
				identifier: streams.identifier,
				title: streams.title,
				channelName: streams.channelName,
			},
		})
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.where(and(eq(markets.status, "active"), gt(markets.expiresAt, new Date())))
		.orderBy(asc(markets.expiresAt), desc(markets.createdAt))
		.limit(limit);
};

export const IN_RESOLUTION_MARKETS_LIMIT = 50;

/**
 * Markets whose trading has closed but that are not resolved yet, across all
 * streams: waiting for their checkpoint, for the resolution scheduler, for
 * approval/settlement, or for an admin review. Most recently closed first,
 * bounded to `limit`. Reads the DB only: no on-chain calls.
 */
export const getInResolutionMarkets = async (
	limit = IN_RESOLUTION_MARKETS_LIMIT,
) => {
	return db
		.select({
			id: markets.id,
			question: markets.question,
			marketPda: markets.marketPda,
			status: markets.status,
			marketType: markets.marketType,
			expiresAt: markets.expiresAt,
			observeAt: markets.observeAt,
			resolution: {
				outcome: marketResolutions.outcome,
				status: marketResolutions.status,
			},
			stream: {
				platform: streams.platform,
				identifier: streams.identifier,
				title: streams.title,
				channelName: streams.channelName,
			},
		})
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.leftJoin(marketResolutions, eq(markets.id, marketResolutions.marketId))
		.where(
			and(lte(markets.expiresAt, new Date()), ne(markets.status, "resolved")),
		)
		.orderBy(desc(markets.expiresAt), desc(markets.id))
		.limit(limit);
};

export const PAST_MARKETS_PAGE_SIZE = 24;

export type TPastMarketsCursor = { expiresAt: Date; id: string };

/**
 * Resolved markets across all streams, most recently closed first.
 * Keyset-paginated on (expiresAt, id). Markets still awaiting their result
 * are served by `getInResolutionMarkets` instead.
 * Reads the DB only: no on-chain calls.
 */
export const getPastMarkets = async ({
	cursor,
	limit = PAST_MARKETS_PAGE_SIZE,
}: {
	cursor?: TPastMarketsCursor | null;
	limit?: number;
}) => {
	const rows = await db
		.select({
			id: markets.id,
			question: markets.question,
			marketPda: markets.marketPda,
			status: markets.status,
			outcome: markets.outcome,
			marketType: markets.marketType,
			expiresAt: markets.expiresAt,
			observeAt: markets.observeAt,
			resolvedAt: markets.resolvedAt,
			resolution: {
				outcome: marketResolutions.outcome,
				status: marketResolutions.status,
			},
			stream: {
				platform: streams.platform,
				identifier: streams.identifier,
				title: streams.title,
				channelName: streams.channelName,
			},
		})
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.leftJoin(marketResolutions, eq(markets.id, marketResolutions.marketId))
		.where(
			and(
				eq(markets.status, "resolved"),
				cursor
					? or(
							lt(markets.expiresAt, cursor.expiresAt),
							and(
								eq(markets.expiresAt, cursor.expiresAt),
								lt(markets.id, cursor.id),
							),
						)
					: undefined,
			),
		)
		.orderBy(desc(markets.expiresAt), desc(markets.id))
		.limit(limit + 1);

	const hasMore = rows.length > limit;
	const items = hasMore ? rows.slice(0, limit) : rows;
	const last = items[items.length - 1];

	return {
		items,
		nextCursor:
			hasMore && last ? { expiresAt: last.expiresAt, id: last.id } : null,
	};
};

export const getMarketsForObservationWindow = async ({
	streamId,
	windowStart,
	windowEnd,
}: {
	streamId: string;
	windowStart: Date;
	windowEnd: Date;
}) => {
	return db
		.select({
			id: markets.id,
			question: markets.question,
			resolutionCriteria: markets.resolutionCriteria,
			resolutionSource: markets.resolutionSource,
			createdAt: markets.createdAt,
			expiresAt: markets.expiresAt,
		})
		.from(markets)
		.where(
			and(
				eq(markets.streamId, streamId),
				// Checkpoint markets resolve from checkpoint frames only, not from
				// "anything visible before the deadline" observations.
				eq(markets.marketType, "legacy"),
				ne(markets.status, "resolved"),
				lt(markets.createdAt, windowEnd),
				gt(markets.expiresAt, windowStart),
			),
		)
		.orderBy(asc(markets.createdAt));
};

export const getMarketByPda = async (marketPda: string) => {
	const allMarkets = await db
		.select()
		.from(markets)
		.where(eq(markets.marketPda, marketPda))
		.limit(1);

	return allMarkets[0];
};

export const saveMarketPriceSnapshot = async ({
	marketId,
	noPrice,
	yesPrice,
	force = false,
}: {
	marketId: string;
	yesPrice: number;
	noPrice: number;
	force?: boolean;
}) => {
	if (
		!Number.isFinite(noPrice) ||
		!Number.isFinite(yesPrice) ||
		noPrice < 0 ||
		noPrice > 1 ||
		yesPrice < 0 ||
		yesPrice > 1 ||
		Math.abs(yesPrice + noPrice - 1) > 1e-6
	) {
		throw new Error("Invalid market price");
	}

	return db.transaction(
		async (tx) => {
			const [market] = await tx
				.select({ id: markets.id })
				.from(markets)
				.where(eq(markets.id, marketId))
				.for("update");

			if (!market) {
				throw new Error("market not found");
			}
			const [latestSnapshpt] = await tx
				.select()
				.from(marketPriceHistory)
				.where(eq(marketPriceHistory.marketId, market.id))
				.orderBy(desc(marketPriceHistory.recordedAt))
				.limit(1);

			const now = new Date();

			if (
				!force &&
				latestSnapshpt &&
				now.getTime() - latestSnapshpt.recordedAt.getTime() < 30_000
			) {
				return null;
			}

			const [snapshot] = await tx
				.insert(marketPriceHistory)
				.values({ marketId, noPrice, yesPrice, recordedAt: now })
				.returning();

			return snapshot;
		},
		{ isolationLevel: "read committed" },
	);
};

export const getMarketPriceHistory = async ({
	marketId,
	period,
	expiresAt,
}: {
	marketId: string;
	period: TPeriod;
	expiresAt: Date;
}) => {
	const durations = {
		"5M": 5 * 60 * 1000,
		"15M": 15 * 60 * 1000,
		"1H": 60 * 60 * 1000,
	};

	const refernceTime = Math.min(Date.now(), expiresAt.getTime());

	const cutOff =
		period === "ALL" ? null : new Date(refernceTime - durations[period]);

	const results = await db
		.select()
		.from(marketPriceHistory)
		.where(
			and(
				eq(marketPriceHistory.marketId, marketId),
				lte(marketPriceHistory.recordedAt, new Date(refernceTime)),
				cutOff ? gte(marketPriceHistory.recordedAt, cutOff) : undefined,
			),
		)
		.orderBy(asc(marketPriceHistory.recordedAt));

	return results;
};

export const getMarketById = async (marketId: string) => {
	const [market] = await db
		.select()
		.from(markets)
		.where(eq(markets.id, marketId))
		.limit(1);

	return market ?? null;
};

export const getMarketsPendingResolution = async () => {
	const cutOff = new Date(Date.now() - RESOLUTION_GRACE_PERIOD_MS);

	return db
		.select({
			id: markets.id,
			streamId: markets.streamId,
			expiresAt: markets.expiresAt,
			createdAt: markets.createdAt,
			marketType: markets.marketType,
			observeAt: markets.observeAt,
		})
		.from(markets)
		.leftJoin(marketResolutions, eq(markets.id, marketResolutions.marketId))
		.where(
			and(
				lte(markets.expiresAt, cutOff),
				ne(markets.status, "resolved"),
				or(
					isNull(marketResolutions.id),
					and(
						eq(marketResolutions.status, "pending"),
						inArray(marketResolutions.outcome, ["YES", "NO"]),
					),
				),
			),
		)
		.orderBy(asc(markets.expiresAt));
};

export const getMarketsPendingSettlement = async () => {
	return db
		.select({
			id: markets.id,
		})
		.from(markets)
		.innerJoin(marketResolutions, eq(markets.id, marketResolutions.marketId))
		.where(
			and(
				lte(markets.expiresAt, new Date()),
				ne(markets.status, "resolved"),
				eq(marketResolutions.status, "approved"),
				eq(marketResolutions.approvedBy, "SYSTEM"),
				inArray(marketResolutions.approvedOutcome, ["YES", "NO"]),
			),
		)
		.orderBy(asc(markets.expiresAt));
};

export const markMarketAsResolved = async (
	marketId: string,
	outcome: "yes" | "no",
	settlementSignature: string | null,
) => {
	const [result] = await db
		.update(markets)
		.set({
			status: "resolved",
			outcome,
			settlementSignature,
			resolvedAt: new Date(),
			updatedAt: new Date(),
		})
		.where(and(eq(markets.id, marketId), ne(markets.status, "resolved")))
		.returning();

	return result ?? null;
};

export const getMarketsByIds = (marketIds: string[]) => {
	if (!marketIds.length) return [];

	return db
		.select({
			id: markets.id,
			status: markets.status,
			outcome: markets.outcome,
			resolvedAt: markets.resolvedAt,
		})
		.from(markets)
		.where(inArray(markets.id, marketIds));
};
