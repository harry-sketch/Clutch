import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { model } from "../llm";
import { RESOLUTION_SYSTEM_PROMPT } from "../prompts/resolution.prompt";
import { createResolutionSchema, type TResolution } from "../schemas";
import type { phixState } from "../state";
import { validateResolution } from "../utils";

export const resolutionNode = async (state: typeof phixState.State) => {
	const { resolutionMarket, marketObservations, evidenceCoverage } = state;

	if (!resolutionMarket) {
		throw new Error("Resolution market is required");
	}

	if (!marketObservations?.length) {
		const resolution: TResolution = {
			outcome: "NEEDS_REVIEW",
			reasoning: "No observations available for this market.",
			evidenceIds: [],
			uncertainty: "The predicted event cannot be verified.",
		};

		return { resolution };
	}

	const context = {
		market: {
			id: resolutionMarket.id,
			question: resolutionMarket.question,
			resolutionCriteria: resolutionMarket.resolutionCriteria,
			resolutionSource: resolutionMarket.resolutionSource,
			createdAt: resolutionMarket.createdAt,
			expiresAt: resolutionMarket.expiresAt,
		},
		evidenceCoverage,
		observations: marketObservations,
	};

	const resolution = await model
		.withStructuredOutput(createResolutionSchema)
		.invoke([
			new SystemMessage(RESOLUTION_SYSTEM_PROMPT),
			new HumanMessage(JSON.stringify(context)),
		]);

	return { resolution: validateResolution(resolution, state) };
};
