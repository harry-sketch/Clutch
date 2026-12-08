import { getRecentChatMessages } from "../../modules/chat/chat.repository";
import { getStreamInsights } from "../../modules/insights/stream-insights.repository";
import {
	getMarketById,
	getMarketsForObservationWindow,
} from "../../modules/market/market.repository";
import { getMarketObservations } from "../../modules/observation/observation.repository";
import { findStreamById } from "../../modules/stream/stream.repository";
import type { TPhixState } from "../state";
import { calculateEvidenceCoverage } from "../utils";

export const contextNode = async (state: TPhixState) => {
	const { streamId, mode, videoBatch, marketId } = state;

	if (mode === "resolution") {
		if (!marketId) {
			throw new Error("Market ID is required");
		}

		const market = await getMarketById(marketId);

		if (!market) {
			throw new Error("Market not found");
		}

		if (market.status === "resolved") {
			throw new Error("Market is already resolved");
		}

		if (market.expiresAt.getTime() > Date.now()) {
			throw new Error("Market has not expired yet");
		}

		const observations = await getMarketObservations(market.id);

		const evidenceCoverage = calculateEvidenceCoverage(
			market.createdAt,
			market.expiresAt,
			observations,
		);

		return {
			streamId: market.streamId,
			resolutionMarket: market,
			marketObservations: observations,
			evidenceCoverage,
		};
	}

	if (mode === "assistant") {
		if (!marketId) {
			throw new Error("Market ID is required");
		}

		const market = await getMarketById(marketId);

		if (!market) {
			throw new Error("Market not found");
		}

		const isOpen =
			market.status === "active" && market.expiresAt.getTime() > Date.now();

		const [streamInsights, observations, messages] = await Promise.all([
			getStreamInsights({ streamId: market.streamId }),
			getMarketObservations(market.id),
			isOpen ? getRecentChatMessages(market.streamId, 60) : [],
		]);

		return {
			streamId: market.streamId,
			resolutionMarket: market,
			marketObservations: observations,
			evidenceCoverage: calculateEvidenceCoverage(
				market.createdAt,
				market.expiresAt,
				observations,
			),
			streamInsights,
			messages,
		};
	}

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

	const messages = await getRecentChatMessages(streamId, 100);

	if (messages.length === 0 && !state.allowEmptyChat) {
		throw new Error("Not enough chat context to generate insights yet");
	}

	return { messages, stream };
};
