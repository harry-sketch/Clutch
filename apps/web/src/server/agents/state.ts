import { Annotation } from "@langchain/langgraph";
import type {
	IChatMessage,
	IVideoObservationBatch,
	TAiStreamType,
} from "@phix/shared";
import type { getMarketsForObservationWindow } from "../modules/market/market.repository";
import type { TAnalysis, TMarket, TObservationResult } from "./schemas";

export const phixState = Annotation.Root({
	streamId: Annotation<string>(),
	analysis: Annotation<TAnalysis>(),
	markets: Annotation<TMarket["markets"]>(),
	stream: Annotation<TAiStreamType>(),
	messages: Annotation<IChatMessage[]>(),
	existingMarkets: Annotation<TMarket["markets"]>(),
	mode: Annotation<"vision" | "analysis">(),
	videoBatch: Annotation<IVideoObservationBatch>(),
	windowId: Annotation<string>(),
	observations: Annotation<TObservationResult["observations"]>(),
	observationMarkets:
		Annotation<Awaited<ReturnType<typeof getMarketsForObservationWindow>>>(),
});

export type TPhixState = typeof phixState.State;
