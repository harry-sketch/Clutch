import type { TMarket } from "./schemas";
import { app } from "./workflow";

const map = new Map<string, TMarket["markets"]>();

export const generateInsights = async (streamId: string) => {
  const existingMarkets = map.get(streamId);

  const result = await app.invoke({
    streamId,
    existingMarkets: existingMarkets ?? [],
  });

  const allMarkets = [...(existingMarkets ?? []), ...result.markets];

  map.set(streamId, allMarkets);

  return { analysis: result.analysis, markets: result.markets };
};
