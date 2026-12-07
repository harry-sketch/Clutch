import { app } from "../../agents/workflow";
import {
	createMarketResolution,
	getMarketResolution,
} from "./resolution.repository";

export const generateMarketResolution = async (marketId: string) => {
	const existing = await getMarketResolution(marketId);

	if (existing) {
		return existing;
	}

	const result = await app.invoke({
		mode: "resolution",
		marketId,
	});

	if (!result.resolution) {
		throw new Error("Failed to generate market resolution");
	}

	return createMarketResolution(marketId, result.resolution);
};
