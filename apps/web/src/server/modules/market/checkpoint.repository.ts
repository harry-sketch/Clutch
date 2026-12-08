import { and, asc, eq, gte, inArray, isNull, lte, ne } from "drizzle-orm";
import { db } from "../../db";
import { markets, streams } from "../../db/schema";
import { CHECKPOINT_WINDOW_MS } from "./checkpoint";

/**
 * Checkpoint markets whose evidence window is open right now. Derived from
 * the database on every tick so a restart never loses scheduled captures.
 */
export const getDueCheckpointMarkets = (now: Date) =>
	db
		.select({
			id: markets.id,
			streamId: markets.streamId,
			marketType: markets.marketType,
			observeAt: markets.observeAt,
			observedViewers: markets.observedViewers,
			roundId: markets.roundId,
			platform: streams.platform,
			identifier: streams.identifier,
		})
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.where(
			and(
				inArray(markets.marketType, ["visual_checkpoint", "viewer_count"]),
				ne(markets.status, "resolved"),
				lte(markets.observeAt, now),
				gte(markets.observeAt, new Date(now.getTime() - CHECKPOINT_WINDOW_MS)),
			),
		)
		.orderBy(asc(markets.observeAt));

/** Visual checkpoint markets whose checkpoint window overlaps the given range. */
export const getVisualCheckpointMarketsInRange = (
	streamId: string,
	rangeStart: Date,
	rangeEnd: Date,
) =>
	db
		.select({ id: markets.id, observeAt: markets.observeAt })
		.from(markets)
		.where(
			and(
				eq(markets.streamId, streamId),
				eq(markets.marketType, "visual_checkpoint"),
				ne(markets.status, "resolved"),
				lte(markets.observeAt, rangeEnd),
				gte(
					markets.observeAt,
					new Date(rangeStart.getTime() - CHECKPOINT_WINDOW_MS),
				),
			),
		);

/** Records the checkpoint viewer reading once; later readings are ignored. */
export const recordObservedViewers = async (
	marketId: string,
	viewers: number,
	observedAt: Date,
) => {
	const [result] = await db
		.update(markets)
		.set({
			observedViewers: viewers,
			observedViewersAt: observedAt,
			updatedAt: new Date(),
		})
		.where(and(eq(markets.id, marketId), isNull(markets.observedViewers)))
		.returning({ id: markets.id });

	return result ?? null;
};
