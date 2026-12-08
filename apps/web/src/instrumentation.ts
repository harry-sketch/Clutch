export async function register() {
	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { startResolutionScheduler } = await import(
			"./server/modules/market/resolution.scheduler"
		);

		const { startCheckpointScheduler } = await import(
			"./server/modules/market/checkpoint.scheduler"
		);

		const { startInsightsScheduler } = await import(
			"./server/modules/insights/insights.scheduler"
		);

		const { startRoundsScheduler } = await import(
			"./server/modules/rounds/rounds.scheduler"
		);

		startResolutionScheduler();
		startCheckpointScheduler();
		startInsightsScheduler();
		startRoundsScheduler();
	}
}
