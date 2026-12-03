import { Annotation } from "@langchain/langgraph";
import type { IChatMessage, TAiStreamType } from "@phix/shared";
import type { TAnalysis, TMarket } from "./schemas";

export const phixState = Annotation.Root({
  streamId: Annotation<string>(),
  analysis: Annotation<TAnalysis>(),
  markets: Annotation<TMarket["markets"]>(),
  stream: Annotation<TAiStreamType>(),
  messages: Annotation<IChatMessage[]>(),
  existingMarkets: Annotation<TMarket["markets"]>(),
});

export type TPhixState = typeof phixState.State;
