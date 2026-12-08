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

/**
 * Visual checkpoint markets: point-in-time questions about a prominent
 * on-screen element, answered from a single frame at the checkpoint.
 * Timing (trading close, checkpoint) is set by the backend, not the model.
 */
export const createCheckpointMarketSchema = z.object({
	// Game (or sport/show) identified from the frames and metadata; "unknown"
	// when it cannot be told. Filled first so the questions follow from it.
	game: z.string(),
	markets: z
		.array(
			z.object({
				question: z.string(),
				resolutionCriteria: z.string(),
				onChainName: z.string(),
				visibleElement: z.string(),
				currentState: z.string(),
			}),
		)
		.max(3),
});

export type TCheckpointMarketDraft = z.infer<
	typeof createCheckpointMarketSchema
>["markets"][number];

// Field order matters: the model fills fields in order, so it must describe
// what it sees and reason before committing to an outcome. With the outcome
// first, a live test produced NO while its own observedState read "6 wickets"
// for a "5 or more wickets" question.
export const createCheckpointVerdictSchema = z.object({
	observedState: z.string(),
	// Is the subject the question names (team, player, element) clearly
	// identified in the screenshot?
	subjectIdentified: z.boolean(),
	// Do the criteria explicitly define NO by the subject's absence, and does a
	// clear, complete frame positively show that absence?
	absenceProven: z.boolean(),
	reasoning: z.string(),
	outcome: z.enum(["YES", "NO", "CANNOT_DETERMINE"]),
	frameIds: z.array(z.string().uuid()),
	uncertainty: z.string(),
});

export type TCheckpointVerdict = z.infer<typeof createCheckpointVerdictSchema>;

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

const assistantFactorSchema = z.object({
	text: z.string(),
	source: z.enum(["chat", "stream_insights", "video_observation"]),
	observationId: z.string().nullable(),
});

export const createAssistantSchema = z.object({
	summary: z.string(),
	supportingYes: z.array(assistantFactorSchema).max(3),
	supportingNo: z.array(assistantFactorSchema).max(3),
	uncertainties: z.array(z.string()).max(4),
	evidenceQuality: z.enum(["low", "moderate", "high"]),
	evidenceQualityReason: z.string(),
	insufficientEvidence: z.boolean(),
});

export type TAssistantSource = z.infer<typeof assistantFactorSchema>["source"];

type TAssistantFactor = {
	text: string;
	source: TAssistantSource;
	timestamp: Date | null;
};

export type TAssistantAnalysis = Omit<
	z.infer<typeof createAssistantSchema>,
	"supportingYes" | "supportingNo"
> & {
	supportingYes: TAssistantFactor[];
	supportingNo: TAssistantFactor[];
	sources: {
		type: TAssistantSource;
		label: string;
		detail: string;
		timestamp: Date | null;
	}[];
	analyzedAt: Date;
};
