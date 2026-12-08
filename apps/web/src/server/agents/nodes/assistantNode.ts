import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { model } from "../llm";
import { ASSISTANT_SYSTEM_PROMPT } from "../prompts/assistant.prompt";
import {
	createAssistantSchema,
	type TAssistantAnalysis,
	type TAssistantSource,
} from "../schemas";
import type { TPhixState } from "../state";

type TFactor = TAssistantAnalysis["supportingYes"][number];

type TModelFactor = {
	text: string;
	source: TAssistantSource;
	observationId: string | null;
};

export const assistantNode = async (state: TPhixState) => {
	const { resolutionMarket: market, streamInsights, evidenceCoverage } = state;

	if (!market) {
		throw new Error("Market is required");
	}

	const observations = (state.marketObservations ?? []).slice(-20);
	const messages = state.messages ?? [];
	const confirmed = observations.filter((o) => o.status === "confirmed");

	const sources: TAssistantAnalysis["sources"] = [];

	if (observations.length > 0) {
		sources.push({
			type: "video_observation",
			label: "Video observations",
			detail: `${observations.length} analyzed, ${confirmed.length} confirmed`,
			timestamp: observations[observations.length - 1]?.windowEnd ?? null,
		});
	}

	if (streamInsights) {
		sources.push({
			type: "stream_insights",
			label: "Saved stream insights",
			detail: "AI summary of audience chat",
			timestamp: streamInsights.updatedAt,
		});
	}

	if (messages.length > 0) {
		sources.push({
			type: "chat",
			label: "Livestream chat",
			detail: `${messages.length} recent messages, unverified`,
			timestamp: null,
		});
	}

	const analyzedAt = new Date();

	if (sources.length === 0) {
		const assistant: TAssistantAnalysis = {
			summary:
				"No livestream chat, stream insights or video observations are available for this market yet.",
			supportingYes: [],
			supportingNo: [],
			uncertainties: [
				"Whether the resolution criteria will be met cannot be assessed without evidence.",
			],
			evidenceQuality: "low",
			evidenceQualityReason: "No evidence has been collected for this market.",
			insufficientEvidence: true,
			sources,
			analyzedAt,
		};

		return { assistant };
	}

	const context = {
		now: analyzedAt,
		market: {
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
			resolutionSource: market.resolutionSource,
			createdAt: market.createdAt,
			expiresAt: market.expiresAt,
			status: market.status,
			outcome: market.outcome,
		},
		videoObservations: observations.map((o) => ({
			id: o.id,
			status: o.status,
			supportedOutcome: o.supportedOutcome,
			eventAt: o.eventAt,
			windowStart: o.windowStart,
			windowEnd: o.windowEnd,
			evidence: o.evidence,
			reasoning: o.reasoning,
			uncertainty: o.uncertainty,
		})),
		evidenceCoverage: observations.length > 0 ? evidenceCoverage : null,
		streamInsights: streamInsights
			? {
					...streamInsights.analysis,
					updatedAt: streamInsights.updatedAt,
				}
			: null,
		untrustedChatMessages: messages.map((m) => ({
			timestamp: m.timestamp,
			message: m.message.slice(0, 300),
		})),
	};

	const result = await model
		.withStructuredOutput(createAssistantSchema)
		.invoke([
			new SystemMessage(ASSISTANT_SYSTEM_PROMPT),
			new HumanMessage(JSON.stringify(context)),
		]);

	const supplied = new Set<string>(sources.map((source) => source.type));

	const observationMap = new Map(observations.map((o) => [o.id, o]));

	const toFactors = (factors: TModelFactor[], outcome: "yes" | "no") =>
		factors.flatMap((factor): TFactor[] => {
			const { source } = factor;

			if (!supplied.has(source)) return [];

			if (source === "video_observation") {
				const observation = observationMap.get(factor.observationId ?? "");

				if (!observation) return [];

				if (observation.status !== "confirmed") return [];

				if (observation.supportedOutcome?.toLowerCase() !== outcome) {
					return [];
				}

				return [
					{
						text: factor.text,
						source,
						timestamp: observation.eventAt ?? observation.windowEnd,
					},
				];
			}

			return [
				{
					text: factor.text,
					source,
					timestamp:
						source === "stream_insights"
							? (streamInsights?.updatedAt ?? null)
							: null,
				},
			];
		});

	const supportingYes = toFactors(result.supportingYes, "yes");

	const supportingNo = toFactors(result.supportingNo, "no");

	const hasConfirmedVideoEvidence = [...supportingYes, ...supportingNo].some(
		(factor) => factor.source === "video_observation",
	);

	const insufficientEvidence =
		result.insufficientEvidence ||
		(supportingYes.length === 0 && supportingNo.length === 0);

	const evidenceQuality: TAssistantAnalysis["evidenceQuality"] =
		insufficientEvidence || !hasConfirmedVideoEvidence
			? "low"
			: result.evidenceQuality;

	const evidenceQualityReason = insufficientEvidence
		? "Insufficient supporting evidence to assess this market."
		: !hasConfirmedVideoEvidence
			? "The analysis is based on audience opinions without supporting confirmed video observations."
			: result.evidenceQualityReason;

	const assistant: TAssistantAnalysis = {
		summary: result.summary,
		supportingYes,
		supportingNo,
		uncertainties: result.uncertainties,
		evidenceQuality,
		evidenceQualityReason,
		insufficientEvidence,
		sources,
		analyzedAt,
	};

	return { assistant };
};
