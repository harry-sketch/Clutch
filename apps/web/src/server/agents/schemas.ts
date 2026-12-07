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

const observationSchema = z.object({
	marketId: z.string().uuid(),
	status: z.enum(["confirmed", "candidate", "not_observed", "not_assessable"]),
	eventAt: z.string().datetime().nullable(),
	supportedOutcome: z.enum(["YES", "NO", "NONE"]),
	frameRefs: z.array(
		z.object({
			index: z.number().int().nonnegative(),
			capturedAt: z.string().datetime(),
		}),
	),
	evidence: z.string(),
	reasoning: z.string(),
	uncertainty: z.string(),
});

export const createObservationSchema = z.object({
	observations: z.array(observationSchema),
});

export type TObservation = z.infer<typeof observationSchema>;

export type TObservationResult = z.infer<typeof createObservationSchema>;

export const createResolutionSchema = z.object({
	outcome: z.enum(["YES", "NO", "INVALID", "NEEDS_REVIEW"]),

	reasoning: z.string(),

	evidenceIds: z.array(z.string().uuid()),

	uncertainty: z.string(),
});

export type TResolution = z.infer<typeof createResolutionSchema>;
