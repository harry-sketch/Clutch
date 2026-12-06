import { TRPCError } from "@trpc/server";
import { findStream } from "../stream/stream.repository";
import type { TVideoBatchIngestion } from "./video.schema";

export const ingestVideoBatch = async (batch: TVideoBatchIngestion) => {
	const stream = await findStream(batch.platform, batch.identifier);

	if (!stream) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "No stream exists for this platform and identifier",
		});
	}

	console.info("[video] batch received", {
		batchId: batch.batchId,
		sessionId: batch.sessionId,
		streamId: stream.id,
		windowStart: batch.windowStart,
		windowEnd: batch.windowEnd,
		expectedFrames: batch.expectedFrames,
		receivedFrames: batch.frames.length,
		byteLength: batch.frames.reduce(
			(total, frame) => total + frame.byteLength,
			0,
		),
		gaps: batch.gaps.map(({ reason }) => reason),
	});

	return {
		batchId: batch.batchId,
		streamId: stream.id,
		receivedFrames: batch.frames.length,
		expectedFrames: batch.expectedFrames,
	};
};
