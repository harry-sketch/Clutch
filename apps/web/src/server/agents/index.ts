import { app } from "./workflow";

export const generateInsights = async (streamId: string) => {
  const result = await app.invoke({
    streamId,
  });

  return { analysis: result.analysis, markets: result.markets };
};
