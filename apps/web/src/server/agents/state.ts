import { Annotation } from "@langchain/langgraph";
import type {
	IChatMessage,
	IVideoObservationBatch,
	TAiStreamType,
} from "@phix/shared";
import type {
	getMarketById,
	getMarketsForObservationWindow,
} from "../modules/market/market.repository";
import type { getMarketObservations } from "../modules/observation/observation.repository";
import type {
	TAnalysis,
	TMarket,
	TObservationResult,
	TResolution,
} from "./schemas";
import type { calculateEvidenceCoverage } from "./utils";

export const phixState = Annotation.Root({
	streamId: Annotation<string>(),
	analysis: Annotation<TAnalysis>(),
	markets: Annotation<TMarket["markets"]>(),
	stream: Annotation<TAiStreamType>(),
	messages: Annotation<IChatMessage[]>(),
	existingMarkets: Annotation<TMarket["markets"]>(),
	mode: Annotation<"vision" | "analysis" | "resolution">(),
	videoBatch: Annotation<IVideoObservationBatch>(),
	windowId: Annotation<string>(),
	observations: Annotation<TObservationResult["observations"]>(),
	observationMarkets:
		Annotation<Awaited<ReturnType<typeof getMarketsForObservationWindow>>>(),
	marketId: Annotation<string>(),
	resolution: Annotation<TResolution>(),
	marketObservations:
		Annotation<Awaited<ReturnType<typeof getMarketObservations>>>(),
	evidenceCoverage: Annotation<ReturnType<typeof calculateEvidenceCoverage>>(),
	resolutionMarket:
		Annotation<NonNullable<Awaited<ReturnType<typeof getMarketById>>>>(),
});

export type TPhixState = typeof phixState.State;
