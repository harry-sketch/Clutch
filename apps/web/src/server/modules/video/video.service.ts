import { TRPCError } from "@trpc/server";
import { visionModel } from "../../agents/llm";
import { app } from "../../agents/workflow";
import { rememberExtensionFrames } from "../capture/recent-extension-frames";
import { storeExtensionCheckpointFrames } from "../market/checkpoint.service";
import {
	completeObservationWindow,
	findObservationWindow,
	insertObservationWindow,
	updateObservationWindowStatus,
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

	const window =
		inserted ?? (await findObservationWindow(stream.id, batch.batchId));

	if (!window) {
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Failed to store the observation window",
		});
	}

	const isDuplicate = !inserted;

	const acknowledgement = {
		windowId: window.id,
		isDuplicate,
		batchId: window.batchId,
		streamId: window.streamId,
		receivedFrames: window.usableFrames,
		expectedFrames: window.expectedFrames,
	};

	if (isDuplicate) {
		return {
			...acknowledgement,
			status: window.status,
		};
	}

	// Checkpoint markets: keep the newest frames as a fallback baseline and any
	// frames inside an open checkpoint window as fallback evidence. Never
	// blocks the existing observation flow.
	rememberExtensionFrames(stream.id, batch.frames);

	try {
		await storeExtensionCheckpointFrames(stream.id, batch);
	} catch (error) {
		console.error("[video] failed to store checkpoint frames", {
			windowId: window.id,
			error,
		});
	}

	try {
		const result = await app.invoke({
			mode: "vision",
			streamId: stream.id,
			videoBatch: batch,
			windowId: window.id,
		});

		const usedVisionModel = result.observationMarkets.some((market) =>
			batch.frames.some((frame) => {
				const capturedAt = Date.parse(frame.capturedAt);

				return (
					capturedAt >= market.createdAt.getTime() &&
					capturedAt < market.expiresAt.getTime()
				);
			}),
		);

		const completed = await completeObservationWindow(
			window.id,
			result.observations,
			usedVisionModel ? visionModel.model : null,
		);

		console.info("[video] batch analyzed", {
			windowId: window.id,
			batchId: batch.batchId,
			observations: completed.observations.length,
		});

		return {
			...acknowledgement,
			status: completed.window.status,
		};
	} catch {
		console.error("[video] batch analysis failed", {
			windowId: window.id,
			batchId: batch.batchId,
		});

		try {
			await updateObservationWindowStatus(
				window.id,
				"failed",
				null,
				"Video observation processing failed",
			);
		} catch {
			console.error("[video] failed to update window status", {
				windowId: window.id,
			});
		}

		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: "Video observation processing failed",
		});
	}
};
