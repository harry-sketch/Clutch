import { TRPCError } from "@trpc/server";
import {
	findObservationWindow,
	insertObservationWindow,
} from "../observation/observation.repository";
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

	const inserted = await insertObservationWindow({
		streamId: stream.id,
		batchId: batch.batchId,
		sessionId: batch.sessionId,
		windowStart: new Date(batch.windowStart),
		windowEnd: new Date(batch.windowEnd),
		expectedFrames: batch.expectedFrames,
		usableFrames: batch.frames.length,
		gaps: batch.gaps,
	});

	// A conflict means this batch was already stored; the existing row is left untouched.
	const window =
		inserted ?? (await findObservationWindow(stream.id, batch.batchId));

	if (!window) {
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Failed to store the observation window",
		});
	}

	const isDuplicate = !inserted;

	console.info("[video] batch received", {
		windowId: window.id,
		isDuplicate,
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
		windowId: window.id,
		isDuplicate,
		batchId: batch.batchId,
		streamId: stream.id,
		receivedFrames: batch.frames.length,
		expectedFrames: batch.expectedFrames,
	};
};
