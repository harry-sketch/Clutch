import { createMarket, prepareMarketParams } from "../solana/market";
import type { TMarket } from "./schemas";
import { app } from "./workflow";

type TCreatedMarket = TMarket["markets"][number] &
  Awaited<ReturnType<typeof createMarket>>;

const map = new Map<string, TCreatedMarket[]>();

export const generateInsights = async (streamId: string) => {
  const existingMarkets = map.get(streamId) ?? [];

  const result = await app.invoke({
    streamId,
    existingMarkets,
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

      createdMarkets.push({
        ...market,
        ...onChainMarket,
      });
    } catch (error) {
      console.error("Market creation failed:", market.question, error);
    }
  }

  const allMarkets = [...existingMarkets, ...createdMarkets];

  map.set(streamId, allMarkets);

  console.log("AI Generated Markets:", result.markets);
  console.log("On-chain Created Markets:", createdMarkets);

  return {
    analysis: result.analysis,
    markets: createdMarkets,
  };
};
