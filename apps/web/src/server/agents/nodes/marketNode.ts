import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { model } from "../llm";
import { MARKET_SYSTEM_PROMPT } from "../prompts/market.prompt";
import { createMarketSchema } from "../schemas";
import type { TPhixState } from "../state";

export const marketNode = async (state: TPhixState) => {
  const { analysis, stream, existingMarkets } = state;

  const response = await model.withStructuredOutput(createMarketSchema).invoke([
    new SystemMessage(MARKET_SYSTEM_PROMPT),
    new HumanMessage(
      JSON.stringify({
        stream,
        analysis,
        existingMarkets,
        currentDate: new Date().toISOString(),
      }),
    ),
  ]);

  const now = Date.now();
  const validMarkets = response.markets.filter(({ expiresAt }) => {
    return now < Date.parse(expiresAt);
  });

  return { markets: validMarkets };
};
