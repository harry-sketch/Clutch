import { getRecentChatMessages } from "../../modules/chat/chat.repository";
import { getMarketsForObservationWindow } from "../../modules/market/market.repository";
import { findStreamById } from "../../modules/stream/stream.repository";
import type { TPhixState } from "../state";

export const contextNode = async (state: TPhixState) => {
	const { streamId, mode, videoBatch } = state;

	const stream = await findStreamById(streamId);

	if (!stream) {
		throw new Error("Stream not found");
	}

	if (mode === "vision") {
		if (!videoBatch) {
			throw new Error("Video batch is required for vision mode");
		}
		const observationMarkets = await getMarketsForObservationWindow({
			streamId,
			windowStart: new Date(videoBatch.windowStart),
			windowEnd: new Date(videoBatch.windowEnd),
		});

		return { stream, observationMarkets };
	}

	const messages = getRecentChatMessages(streamId, 100);

	if ((await messages).length === 0) {
		throw new Error("Not enough chat context to generate insights yet");
	}

	return { messages, stream };
};
