export async function register() {
	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { startResolutionScheduler } = await import(
			"./server/modules/market/resolution.scheduler"
		);

		const { startInsightsScheduler } = await import(
			"./server/modules/insights/insights.scheduler"
		);

		startResolutionScheduler();
		startInsightsScheduler();
	}
}
