import { ChatOpenAI } from "@langchain/openai";
import { env } from "../../env";

export const model = new ChatOpenAI({
	model: "gpt-6-luna",
	temperature: 0,
	apiKey: env.OPENAI_API_KEY,
	maxRetries: 3,
	maxTokens: 800,
	reasoning: {
		effort: "none",
	},
});

export const visionModel = new ChatOpenAI({
	model: "gpt-6-luna",
	temperature: 0,
	apiKey: env.OPENAI_API_KEY,
	maxRetries: 3,
	maxTokens: 3000,
	reasoning: {
		effort: "none",
	},
});
