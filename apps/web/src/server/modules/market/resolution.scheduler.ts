import {
	processExpiredMarkets,
	processPendingSettlements,
} from "./resolution.service";

export const RESOLUTION_INTERVAL_MS = 60_000;

const globalForScheduler = globalThis as typeof globalThis & {
	resolutionScheduler?: ReturnType<typeof setInterval>;
};

export const startResolutionScheduler = () => {
	if (globalForScheduler.resolutionScheduler) return;

	let isRunning = false;

	const run = async () => {
		if (isRunning) return;

		isRunning = true;

		try {
			await processExpiredMarkets();
		} catch (error) {
			console.error("[resolution] Scheduler failed", error);
		}

		try {
			await processPendingSettlements();
		} catch (error) {
			console.error("[settlement] Scheduler failed", error);
		} finally {
			isRunning = false;
		}
	};

	globalForScheduler.resolutionScheduler = setInterval(
		() => void run(),
		RESOLUTION_INTERVAL_MS,
	);

	console.info("[resolution] Scheduler started");
};
