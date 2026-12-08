import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db";
import { markets, streamRounds, streams } from "../../db/schema";
import type { TRoundSummary } from "./rounds.logic";

const STREAM_STARTS_RECHECK_MS = 60_000;

let streamStartsCheck: { ready: boolean; checkedAt: number } | null = null;

/**
 * False until migration 0014 (web_stream_starts) has been applied. Until then
 * rounds keep working from the other interest signals; re-checked every
 * minute so applying the migration needs no restart.
 */
export const isStreamStartsReady = async () => {
	const now = Date.now();

	if (
		streamStartsCheck?.ready ||
		(streamStartsCheck &&
			now - streamStartsCheck.checkedAt < STREAM_STARTS_RECHECK_MS)
	) {
		return streamStartsCheck.ready;
	}

	const rows = await db.execute<{ ready: boolean }>(
		sql`select to_regclass('public.web_stream_starts') is not null as ready`,
	);

	streamStartsCheck = { ready: rows[0]?.ready === true, checkedAt: now };

	return streamStartsCheck.ready;
};

export type TRoundCandidate = {
	streamId: string;
	platform: "youtube" | "twitch" | "kick";
	identifier: string;
	lastInterestAt: Date;
};

/**
 * Streams with interest since `since`, from existing signals only:
 * extension chat ingestion (`chat_messages`), extension video ingestion
 * (`observation_windows`), trades on the stream's markets (`web_trades`),
 * manually generated markets (markets without a round) and "Start markets"
 * presses on the website (`web_stream_starts`).
 */
export const getRoundCandidates = async (
	since: Date,
): Promise<TRoundCandidate[]> => {
	// Raw SQL parameters are not type-mapped by postgres-js: send ISO text.
	const sinceIso = since.toISOString();

	const webStarts = (await isStreamStartsReady())
		? sql`
			union all
			select stream_id, max(created_at) as at
			from web_stream_starts where created_at >= ${sinceIso}::timestamptz
			group by stream_id`
		: sql``;

	const rows = await db.execute<{
		stream_id: string;
		platform: TRoundCandidate["platform"];
		identifier: string;
		last_interest_at: string | Date;
	}>(sql`
		with interest as (
			select stream_id, max(created_at) as at
			from chat_messages where created_at >= ${sinceIso}::timestamptz
			group by stream_id
			union all
			select stream_id, max(created_at) as at
			from observation_windows where created_at >= ${sinceIso}::timestamptz
			group by stream_id
			union all
			select m.stream_id, max(t.executed_at) as at
			from web_trades t inner join markets m on m.id = t.market_id
			where t.executed_at >= ${sinceIso}::timestamptz
			group by m.stream_id
			union all
			select stream_id, max(created_at) as at
			from markets where round_id is null and created_at >= ${sinceIso}::timestamptz
			group by stream_id
			${webStarts}
		)
		select s.id as stream_id, s.platform, s.identifier, max(i.at) as last_interest_at
		from interest i inner join streams s on s.id = i.stream_id
		group by s.id, s.platform, s.identifier
	`);

	return rows.map((row) => ({
		streamId: row.stream_id,
		platform: row.platform,
		identifier: row.identifier,
		lastInterestAt: new Date(row.last_interest_at),
	}));
};

const roundSummary = {
	id: streamRounds.id,
	streamId: streamRounds.streamId,
	roundNumber: streamRounds.roundNumber,
	startsAt: streamRounds.startsAt,
	// The round's own checkpoint or its latest persisted market checkpoint,
	// whichever is later: a restart between a market insert and the round
	// update must not let the next round start before that market's checkpoint.
	// Spelled out: Drizzle drops table prefixes in a single-table select list,
	// which would make the subquery's columns resolve to `markets`.
	observeAt:
		sql<Date | null>`greatest("stream_rounds"."observe_at", (select max(round_market.observe_at) from markets round_market where round_market.round_id = "stream_rounds"."id"))`.mapWith(
			streamRounds.observeAt,
		),
};

/** Latest round (highest number) per stream, with its effective checkpoint. */
export const getLatestRounds = async (streamIds: string[]) => {
	const latest = new Map<string, TRoundSummary>();

	if (streamIds.length === 0) return latest;

	const rows = await db
		.selectDistinctOn([streamRounds.streamId], roundSummary)
		.from(streamRounds)
		.where(inArray(streamRounds.streamId, streamIds))
		.orderBy(streamRounds.streamId, desc(streamRounds.roundNumber));

	for (const row of rows) latest.set(row.streamId, row);

	return latest;
};

/**
 * Claims a round slot. Returns null when another tick or instance already
 * created this (stream, round number): the uniqueness constraint is the
 * double-creation guard.
 */
export const claimRound = async (round: {
	streamId: string;
	roundNumber: number;
	startsAt: Date;
	chainedFromRoundId: string | null;
}) => {
	const [row] = await db
		.insert(streamRounds)
		.values({ ...round, status: "creating" })
		.onConflictDoNothing({
			target: [streamRounds.streamId, streamRounds.roundNumber],
		})
		.returning({ id: streamRounds.id });

	return row ?? null;
};

/** Releases a claim that produced nothing (stream offline); only while no market references it. */
export const releaseRoundClaim = async (roundId: string) => {
	await db
		.delete(streamRounds)
		.where(
			and(
				eq(streamRounds.id, roundId),
				eq(streamRounds.status, "creating"),
				sql`not exists (select 1 from ${markets} where ${markets.roundId} = ${roundId})`,
			),
		);
};

export const updateRound = async (
	roundId: string,
	patch: Partial<
		Pick<
			typeof streamRounds.$inferInsert,
			| "status"
			| "baselineAt"
			| "baselineViewers"
			| "visualAttempted"
			| "visualMarketCount"
			| "viewerMarketCount"
			| "note"
		>
	>,
) => {
	await db
		.update(streamRounds)
		.set({ ...patch, updatedAt: new Date() })
		.where(eq(streamRounds.id, roundId));
};

/** Keeps the round's checkpoint at the latest checkpoint among its markets. */
export const extendRoundCheckpoint = async (
	roundId: string,
	observeAt: Date,
) => {
	const observeIso = observeAt.toISOString();

	await db
		.update(streamRounds)
		.set({
			observeAt: sql`greatest(coalesce(${streamRounds.observeAt}, ${observeIso}::timestamptz), ${observeIso}::timestamptz)`,
			updatedAt: new Date(),
		})
		.where(eq(streamRounds.id, roundId));
};

/** Rounds of a stream, newest first (visual back-off input). */
export const getRoundHistory = (streamId: string, limit: number) =>
	db
		.select({
			startsAt: streamRounds.startsAt,
			visualAttempted: streamRounds.visualAttempted,
			visualMarketCount: streamRounds.visualMarketCount,
		})
		.from(streamRounds)
		.where(eq(streamRounds.streamId, streamId))
		.orderBy(desc(streamRounds.roundNumber))
		.limit(limit);

/** Checkpoint markets of a round, for settling them with the next round's capture. */
export const getRoundCheckpointMarkets = (roundId: string) =>
	db
		.select({
			id: markets.id,
			marketType: markets.marketType,
			observeAt: markets.observeAt,
			observedViewers: markets.observedViewers,
			observedViewersAt: markets.observedViewersAt,
		})
		.from(markets)
		.where(eq(markets.roundId, roundId))
		.orderBy(asc(markets.createdAt));

/** Recent visual markets of a stream, newest first: shown to the generator and used to drop repeats. */
export const getRecentVisualMarkets = (streamId: string, limit: number) =>
	db
		.select({
			onChainName: markets.onChainName,
			question: markets.question,
			resolutionCriteria: markets.resolutionCriteria,
			resolutionSource: markets.resolutionSource,
			expiresAt: markets.expiresAt,
		})
		.from(markets)
		.where(
			and(
				eq(markets.streamId, streamId),
				eq(markets.marketType, "visual_checkpoint"),
			),
		)
		.orderBy(desc(markets.createdAt))
		.limit(limit);

/** Round history with each round's markets, for the read API. */
export const getStreamRounds = async (
	platform: "youtube" | "twitch" | "kick",
	identifier: string,
	limit: number,
) => {
	const [stream] = await db
		.select({ id: streams.id })
		.from(streams)
		.where(
			and(eq(streams.platform, platform), eq(streams.identifier, identifier)),
		)
		.limit(1);

	if (!stream) return null;

	const rounds = await db
		.select({
			id: streamRounds.id,
			roundNumber: streamRounds.roundNumber,
			status: streamRounds.status,
			startsAt: streamRounds.startsAt,
			chainedFromRoundId: streamRounds.chainedFromRoundId,
			baselineAt: streamRounds.baselineAt,
			baselineViewers: streamRounds.baselineViewers,
			observeAt: streamRounds.observeAt,
			visualAttempted: streamRounds.visualAttempted,
			visualMarketCount: streamRounds.visualMarketCount,
			viewerMarketCount: streamRounds.viewerMarketCount,
			note: streamRounds.note,
			createdAt: streamRounds.createdAt,
		})
		.from(streamRounds)
		.where(eq(streamRounds.streamId, stream.id))
		.orderBy(desc(streamRounds.roundNumber))
		.limit(limit);

	const roundMarkets =
		rounds.length === 0
			? []
			: await db
					.select({
						id: markets.id,
						roundId: markets.roundId,
						question: markets.question,
						onChainName: markets.onChainName,
						marketPda: markets.marketPda,
						marketType: markets.marketType,
						status: markets.status,
						outcome: markets.outcome,
						expiresAt: markets.expiresAt,
						observeAt: markets.observeAt,
						baselineViewers: markets.baselineViewers,
						targetViewers: markets.targetViewers,
						observedViewers: markets.observedViewers,
						createdAt: markets.createdAt,
					})
					.from(markets)
					.where(
						inArray(
							markets.roundId,
							rounds.map((round) => round.id),
						),
					)
					.orderBy(asc(markets.createdAt));

	return { streamId: stream.id, rounds, roundMarkets };
};

/** False until migration 0013 (stream_rounds, markets.round_id) has been applied. */
export const isRoundsSchemaReady = async () => {
	const rows = await db.execute<{ ready: boolean }>(sql`
		select
			to_regclass('public.stream_rounds') is not null
			and exists (
				select 1 from information_schema.columns
				where table_schema = 'public' and table_name = 'markets'
					and column_name = 'round_id'
			) as ready
	`);

	return rows[0]?.ready === true;
};
