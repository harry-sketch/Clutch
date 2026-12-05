import { upsertStreamInsights } from "../modules/insights/stream-insights.repository";
import {
	getMarketsByStreamId,
	insertMarket,
} from "../modules/market/market.repository";
import { createMarket, prepareMarketParams } from "../solana/market";
import type { TMarket } from "./schemas";
import { app } from "./workflow";

type TCreatedMarket = TMarket["markets"][number] &
	Awaited<ReturnType<typeof createMarket>>;

export const generateInsights = async (streamId: string) => {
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

	await upsertStreamInsights({ streamId, analysis: result.analysis });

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

			const insertedMarket = await insertMarket({
				streamId: result.streamId,
				question: market.question,
				onChainName: market.onChainName,
				expiresAt: new Date(market.expiresAt),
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
