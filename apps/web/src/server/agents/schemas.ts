import z from "zod";

export const createAnalysisSchema = z.object({
  summary: z.string().min(1),
  sentiment: z.enum(["positive", "negative", "neutral"]),
  trendingTopics: z.array(z.string()),
  detectedEvents: z.array(z.string()),
});

export type TAnalysis = z.infer<typeof createAnalysisSchema>;

export const createMarketSchema = z.object({
  markets: z
    .array(
      z.object({
        question: z.string(),
        resolutionCriteria: z.string(),
        resolutionSource: z.string(),
        expiresAt: z.string().datetime(),
        onChainName: z.string(),
      }),
    )
    .max(3),
});

export type TMarket = z.infer<typeof createMarketSchema>;
