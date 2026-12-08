import { Annotation } from "@langchain/langgraph";
import type {
	IChatMessage,
	IVideoObservationBatch,
	TAiStreamType,
} from "@phix/shared";
import type { getStreamInsights } from "../modules/insights/stream-insights.repository";
import type {
	getMarketById,
	getMarketsForObservationWindow,
} from "../modules/market/market.repository";
import type { getMarketObservations } from "../modules/observation/observation.repository";
import type {
	TAnalysis,
	TAssistantAnalysis,
	TCheckpointMarketDraft,
	TMarket,
	TObservationResult,
	TResolution,
} from "./schemas";
import type { calculateEvidenceCoverage } from "./utils";

export const phixState = Annotation.Root({
	streamId: Annotation<string>(),
	analysis: Annotation<TAnalysis>(),
	markets: Annotation<TMarket["markets"]>(),
	// Live frames captured at generation time, shown to the market agent.
	baselineFrames: Annotation<{ dataUrl: string; capturedAt: string }[]>(),
	checkpointMarkets: Annotation<TCheckpointMarketDraft[]>(),
	stream: Annotation<TAiStreamType>(),
	messages: Annotation<IChatMessage[]>(),
	// Automatic rounds generate from title/channel + frames when there is no chat.
	allowEmptyChat: Annotation<boolean>(),
	existingMarkets: Annotation<TMarket["markets"]>(),
	mode: Annotation<"vision" | "analysis" | "resolution" | "assistant">(),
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
	streamInsights: Annotation<Awaited<ReturnType<typeof getStreamInsights>>>(),
	assistant: Annotation<TAssistantAnalysis>(),
});

export type TPhixState = typeof phixState.State;
