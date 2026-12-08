import { TRPCError } from "@trpc/server";
import type { TAssistantAnalysis } from "../../agents/schemas";
import { app } from "../../agents/workflow";
import { getMarketById } from "../market/market.repository";

const CACHE_TTL_MS = 60_000;

const cache = new Map<
	string,
	{ analysis: TAssistantAnalysis; expiresAt: number }
>();

const inFlight = new Map<string, Promise<TAssistantAnalysis>>();

export const analyzeMarket = (marketId: string) => {
	const cached = cache.get(marketId);

	if (cached && cached.expiresAt > Date.now()) {
		return Promise.resolve(cached.analysis);
	}

	const pending = inFlight.get(marketId);

	if (pending) return pending;

	const request = (async () => {
		const market = await getMarketById(marketId);

		if (!market) {
			throw new TRPCError({ code: "NOT_FOUND", message: "Market not found" });
		}

		const result = await app.invoke({ mode: "assistant", marketId });

		if (!result.assistant) {
			throw new Error("Failed to generate market analysis");
		}

		cache.set(marketId, {
			analysis: result.assistant,
			expiresAt: Date.now() + CACHE_TTL_MS,
		});

		return result.assistant;
	})().finally(() => inFlight.delete(marketId));

	inFlight.set(marketId, request);

	return request;
};
