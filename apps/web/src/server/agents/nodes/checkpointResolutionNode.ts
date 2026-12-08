import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { visionModel } from "../llm";
import { CHECKPOINT_RESOLUTION_SYSTEM_PROMPT } from "../prompts/checkpoint-resolution.prompt";
import { createCheckpointVerdictSchema } from "../schemas";

/**
 * Vision verdict for a visual checkpoint market. The model sees only the
 * checkpoint frames; validation of the verdict happens in the caller.
 */
export const judgeCheckpointFrames = async ({
	market,
	frames,
}: {
	market: {
		question: string;
		resolutionCriteria: string;
		observeAt: Date;
	};
	frames: { id: string; capturedAt: Date; dataUrl: string }[];
}) => {
	return visionModel
		.withStructuredOutput(createCheckpointVerdictSchema)
		.invoke([
			new SystemMessage(CHECKPOINT_RESOLUTION_SYSTEM_PROMPT),
			new HumanMessage({
				content: [
					{
						type: "text",
						text: JSON.stringify({
							question: market.question,
							resolutionCriteria: market.resolutionCriteria,
							checkpointAt: market.observeAt.toISOString(),
						}),
					},
					...frames.flatMap((frame) => [
						{
							type: "text" as const,
							text: `Frame id: ${frame.id}, captured at: ${frame.capturedAt.toISOString()}`,
						},
						{
							type: "image_url" as const,
							image_url: { url: frame.dataUrl },
						},
					]),
				],
			}),
		]);
};
