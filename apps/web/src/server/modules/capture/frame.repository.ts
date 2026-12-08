import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { marketFrames } from "../../db/schema";

/**
 * Storage for checkpoint market frames. Postgres-backed for now.
 * TODO: move image bytes to object storage and keep only references here.
 */

export type TInsertMarketFrame = {
	marketId: string;
	kind: "baseline" | "checkpoint";
	source: "server" | "extension";
	capturedAt: Date;
	mimeType: string;
	imageBase64: string;
};

export const insertMarketFrames = async (frames: TInsertMarketFrame[]) => {
	if (frames.length === 0) return [];

	return db
		.insert(marketFrames)
		.values(frames)
		.onConflictDoNothing({
			target: [
				marketFrames.marketId,
				marketFrames.kind,
				marketFrames.source,
				marketFrames.capturedAt,
			],
		})
		.returning({ id: marketFrames.id });
};

const frameMetadata = {
	id: marketFrames.id,
	marketId: marketFrames.marketId,
	kind: marketFrames.kind,
	source: marketFrames.source,
	capturedAt: marketFrames.capturedAt,
	mimeType: marketFrames.mimeType,
};

export const getMarketFrameMetadata = (
	marketId: string,
	kind: "baseline" | "checkpoint",
) =>
	db
		.select(frameMetadata)
		.from(marketFrames)
		.where(
			and(eq(marketFrames.marketId, marketId), eq(marketFrames.kind, kind)),
		)
		.orderBy(asc(marketFrames.capturedAt));

export const getMarketFramesWithImages = (frameIds: string[]) => {
	if (frameIds.length === 0) return Promise.resolve([]);

	return db
		.select({ ...frameMetadata, imageBase64: marketFrames.imageBase64 })
		.from(marketFrames)
		.where(inArray(marketFrames.id, frameIds))
		.orderBy(asc(marketFrames.capturedAt));
};

/** Market ids (from the given list) that already have a server checkpoint frame. */
export const getMarketsWithServerCheckpointFrame = async (
	marketIds: string[],
) => {
	if (marketIds.length === 0) return new Set<string>();

	const rows = await db
		.selectDistinct({ marketId: marketFrames.marketId })
		.from(marketFrames)
		.where(
			and(
				inArray(marketFrames.marketId, marketIds),
				eq(marketFrames.kind, "checkpoint"),
				eq(marketFrames.source, "server"),
			),
		);

	return new Set(rows.map((row) => row.marketId));
};
