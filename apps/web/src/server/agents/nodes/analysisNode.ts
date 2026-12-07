import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { model } from "../llm";
import { ANALYSIS_SYSTEM_PROMPT } from "../prompts/analysis.prompt";
import { createAnalysisSchema } from "../schemas";
import type { TPhixState } from "../state";

export const analysisNode = async (state: TPhixState) => {
	const { stream, messages } = state;

	console.info("[analysis] Chat context", {
		isArray: Array.isArray(messages),
		totalMessages: messages.length,
	});

	const response = await model
		.withStructuredOutput(createAnalysisSchema)
		.invoke([
			new SystemMessage(ANALYSIS_SYSTEM_PROMPT),
			new HumanMessage(JSON.stringify({ stream, messages })),
		]);

	return { analysis: response };
};
