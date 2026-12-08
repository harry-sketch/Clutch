import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { db } from "../../db";
import { markets, streamStarts, streams } from "../../db/schema";

export const insertStreamStart = async (row: {
	streamId: string;
	userId: string;
	startedRound: boolean;
}) => {
	await db.insert(streamStarts).values(row);
};

/** The user's latest "Start markets" press that started a round. */
export const getLastRoundStartByUser = async (userId: string) => {
	const [row] = await db
		.select({ createdAt: streamStarts.createdAt })
		.from(streamStarts)
		.where(
			and(eq(streamStarts.userId, userId), eq(streamStarts.startedRound, true)),
		)
		.orderBy(desc(streamStarts.createdAt))
		.limit(1);

	return row?.createdAt ?? null;
};

/** Markets of the stream that are still open for trading. */
export const countOpenMarkets = async (streamId: string) => {
	const rows = await db
		.select({ id: markets.id })
		.from(markets)
		.where(
			and(
				eq(markets.streamId, streamId),
				eq(markets.status, "active"),
				gt(markets.expiresAt, new Date()),
			),
		);

	return rows.length;
};

/** Open-market counts of YouTube videos, for the discovery "Markets live" badge. */
export const getOpenMarketCountsByVideo = async (videoIds: string[]) => {
	const counts = new Map<string, number>();

	if (videoIds.length === 0) return counts;

	const rows = await db
		.select({ identifier: streams.identifier })
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.where(
			and(
				eq(streams.platform, "youtube"),
				inArray(streams.identifier, videoIds),
				eq(markets.status, "active"),
				gt(markets.expiresAt, new Date()),
			),
		);

	for (const row of rows) {
		counts.set(row.identifier, (counts.get(row.identifier) ?? 0) + 1);
	}

	return counts;
};
