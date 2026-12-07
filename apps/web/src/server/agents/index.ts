import { getRecentChatMessages } from "../modules/chat/chat.repository";
import { upsertStreamInsights } from "../modules/insights/stream-insights.repository";
import {
	getMarketsByStreamId,
	insertMarket,
} from "../modules/market/market.repository";
import { createMarket, getMarket, prepareMarketParams } from "../solana/market";
import type { TMarket } from "./schemas";
import { app } from "./workflow";

type TCreatedMarket = TMarket["markets"][number] &
	Awaited<ReturnType<typeof createMarket>>;

const generatingStreams = new Set<string>();

export const executeInsightsGeneration = async (streamId: string) => {
	const existingMarkets = await getMarketsByStreamId(streamId);

	const result = await app.invoke({
		streamId,
		existingMarkets: existingMarkets.map((market) => ({
			onChainName: market.onChainName,
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
			resolutionSource: market.resolutionSource,
			expiresAt: market.expiresAt.toISOString(),
		})),
	});

	await upsertStreamInsights({
		streamId,
		analysis: result.analysis,
	});

	const createdMarkets: TCreatedMarket[] = [];

	for (const market of result.markets) {
		try {
			const params = prepareMarketParams(market);

			const onChainMarket = await createMarket(
				params.name,
				params.durationSecs,
				params.initialPriceBps,
				params.depositUsdc,
			);

			const marketAccount = await getMarket(onChainMarket.marketPda);

			if (!marketAccount) {
				throw new Error("Created on-chain market not found");
			}

			const expiresAt = new Date(marketAccount.endTs.toNumber() * 1000);

			const insertedMarket = await insertMarket({
				streamId: result.streamId,
				question: market.question,
				onChainName: market.onChainName,
				expiresAt,
				resolutionCriteria: market.resolutionCriteria,
				resolutionSource: market.resolutionSource,
				marketId: String(onChainMarket.marketId),
				marketPda: onChainMarket.marketPda,
				signature: onChainMarket.signature,
			});

			if (!insertedMarket) continue;

			createdMarkets.push({
				...market,
				...onChainMarket,
				expiresAt: expiresAt.toISOString(),
			});
		} catch (error) {
			console.error("Market creation failed:", market.question, error);
		}
	}

	return {
		analysis: result.analysis,
		markets: createdMarkets,
	};
};

export const generateInsights = async (streamId: string) => {
	if (generatingStreams.has(streamId)) {
		throw new Error("Insights generation already in progress");
	}

	generatingStreams.add(streamId);

	try {
		return await executeInsightsGeneration(streamId);
	} finally {
		generatingStreams.delete(streamId);
	}
};

const MIN_CHAT_MESSAGES = 20;

const AUTO_GENERATION_COOLDOWN = 5 * 60 * 1000;

const lastAutoGeneration = new Map<string, number>();

export const autoGenerateInsights = async (streamId: string) => {
	if (generatingStreams.has(streamId)) {
		return null;
	}

	const lastAttempt = lastAutoGeneration.get(streamId);

	if (
		lastAttempt !== undefined &&
		Date.now() - lastAttempt < AUTO_GENERATION_COOLDOWN
	) {
		return null;
	}

	generatingStreams.add(streamId);

	try {
		const existingMarkets = await getMarketsByStreamId(streamId);

		const hasActiveMarket = existingMarkets.some(
			(market) =>
				market.status === "active" && market.expiresAt.getTime() > Date.now(),
		);

		if (hasActiveMarket) {
			return null;
		}

		const messages = await getRecentChatMessages(streamId, MIN_CHAT_MESSAGES);

		if (messages.length < MIN_CHAT_MESSAGES) {
			return null;
		}

		lastAutoGeneration.set(streamId, Date.now());

		return await executeInsightsGeneration(streamId);
	} finally {
		generatingStreams.delete(streamId);
	}
};
