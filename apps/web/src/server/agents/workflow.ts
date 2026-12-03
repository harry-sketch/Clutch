import { END, START, StateGraph } from "@langchain/langgraph";
import { analysisNode } from "./nodes/analysisNode";
import { contextNode } from "./nodes/contextNode";
import { marketNode } from "./nodes/marketNode";
import { phixState } from "./state";

const workflow = new StateGraph(phixState)
  .addNode("context-node", contextNode)
  .addNode("analysis-node", analysisNode)
  .addNode("market-node", marketNode)
  .addEdge(START, "context-node")
  .addEdge("context-node", "analysis-node")
  .addEdge("analysis-node", "market-node")
  .addEdge("market-node", END);

export const app = workflow.compile();
