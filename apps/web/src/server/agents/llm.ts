import { ChatOpenAI } from "@langchain/openai";
import { env } from "../../env";

export const model = new ChatOpenAI({
  model: "gpt-6-luna",
  temperature: 0,
  apiKey: env.OPEN_AI_API_KEY,
  maxRetries: 3,
  maxTokens: 800,
  reasoning: {
    effort: "none",
  },
});
