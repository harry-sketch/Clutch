import { END, START, StateGraph } from "@langchain/langgraph";
import { analysisNode } from "./nodes/analysisNode";
import { assistantNode } from "./nodes/assistantNode";
import { contextNode } from "./nodes/contextNode";
import { marketNode } from "./nodes/marketNode";
import { resolutionNode } from "./nodes/resolutionNode";
import { visionNode } from "./nodes/visionNode";
import { shouldContinue } from "./shouldContinue";
import { phixState } from "./state";

const workflow = new StateGraph(phixState)
	.addNode("context-node", contextNode)
	.addNode("vision-node", visionNode)
	.addNode("analysis-node", analysisNode)
	.addNode("market-node", marketNode)
	.addNode("resolution-node", resolutionNode)
	.addNode("assistant-node", assistantNode)
	.addEdge(START, "context-node")
	.addConditionalEdges("context-node", shouldContinue, {
		vision: "vision-node",
		analysis: "analysis-node",
		resolution: "resolution-node",
		assistant: "assistant-node",
	})
	.addEdge("vision-node", END)
	.addEdge("analysis-node", "market-node")
	.addEdge("market-node", END)
	.addEdge("resolution-node", END)
	.addEdge("assistant-node", END);

export const app = workflow.compile();
