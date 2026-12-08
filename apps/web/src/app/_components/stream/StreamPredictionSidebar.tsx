"use client";

import type { IMarketView } from "@phix/shared";
import PredictionSidebar from "../market/PredictionSidebar";
import { useStreamGeneration } from "./StreamGeneration";

interface Props {
	marketView: IMarketView[];
}

/**
 * The stream page's market list with round-creation progress: placeholders
 * and a live status line from "Start markets" until the new markets are in
 * the (server-rendered) list, or a clear message when creation failed.
 */
const StreamPredictionSidebar: React.FC<Props> = ({ marketView }) => {
	const generation = useStreamGeneration();

	if (!generation) return <PredictionSidebar marketView={marketView} />;

	const { generating, phaseLabel, failure, current, now } = generation;

	// Markets of the current round can be in the round data a moment before
	// the refreshed server list has them; keep the placeholders until then.
	const listedIds = new Set(marketView.map((market) => market.id));
	const awaitingList =
		current?.markets.some(
			(market) =>
				market.status === "active" &&
				market.expiresAt.getTime() > now &&
				!listedIds.has(market.id),
		) ?? false;

	const pending =
		generating || awaitingList
			? { label: generating ? phaseLabel : "Loading new markets…" }
			: null;

	return (
		<PredictionSidebar
			failureMessage={failure?.message ?? null}
			marketView={marketView}
			pending={pending}
		/>
	);
};

export default StreamPredictionSidebar;
