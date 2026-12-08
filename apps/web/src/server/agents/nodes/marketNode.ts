import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import type z from "zod";
import { parseCheckpointDraftQuestion } from "../../modules/market/checkpoint";
import { MAX_MARKET_NAME_BYTES } from "../../solana/constants";
import { visionModel } from "../llm";
import { MARKET_SYSTEM_PROMPT } from "../prompts/market.prompt";
import { createCheckpointMarketSchema } from "../schemas";
import type { TPhixState } from "../state";

export const marketNode = async (state: TPhixState) => {
	const { analysis, stream, existingMarkets, baselineFrames } = state;

	// Without the current screen the generator can only guess, which is what
	// produced ambiguous markets before; skip visual markets instead.
	if (!baselineFrames?.length) {
		console.info("[markets] No baseline frames; skipping visual markets", {
			streamId: stream?.id,
		});

		return { checkpointMarkets: [] };
	}

	// A failed draft call must not abort the cycle: the viewer market is
	// created after this node and does not depend on it.
	let response: z.infer<typeof createCheckpointMarketSchema>;

	try {
		response = await visionModel
			.withStructuredOutput(createCheckpointMarketSchema)
			.invoke([
				new SystemMessage(MARKET_SYSTEM_PROMPT),
				new HumanMessage({
					content: [
						{
							type: "text",
							text: JSON.stringify({
								stream,
								analysis,
								existingMarkets: existingMarkets?.map((market) => ({
									question: market.question,
									resolutionCriteria: market.resolutionCriteria,
								})),
								currentDate: new Date().toISOString(),
							}),
						},
						...baselineFrames.flatMap((frame, index) => [
							{
								type: "text" as const,
								text: `Current frame ${index + 1} of ${baselineFrames.length}, captured at ${frame.capturedAt}`,
							},
							{
								type: "image_url" as const,
								image_url: { url: frame.dataUrl },
							},
						]),
					],
				}),
			]);
	} catch (error) {
		console.error("[markets] Visual draft generation failed", {
			streamId: stream?.id,
			error,
		});

		return { checkpointMarkets: [] };
	}

	const checkpointMarkets = response.markets.filter((market) => {
		const name = market.onChainName.trim();
		const nameBytes = Buffer.byteLength(name, "utf8");

		return (
			// Drafts must be "At the 10-minute mark, will <state>?" so the backend
			// can swap the relative phrase for the exact observation time.
			parseCheckpointDraftQuestion(market.question) !== null &&
			market.resolutionCriteria.trim().length > 0 &&
			name.length > 0 &&
			nameBytes <= MAX_MARKET_NAME_BYTES
		);
	});

	console.info("[markets] Visual drafts", {
		streamId: stream?.id,
		game: response.game,
		drafts: response.markets.map((market) => market.question),
	});

	if (checkpointMarkets.length !== response.markets.length) {
		console.warn("[markets] Dropped malformed checkpoint markets", {
			streamId: stream?.id,
			dropped: response.markets.length - checkpointMarkets.length,
		});
	}

	return { checkpointMarkets };
};
