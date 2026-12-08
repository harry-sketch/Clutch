import { ROUNDS_CONFIG } from "./rounds.config";
import { processRounds } from "./rounds.service";
import { isAutoRoundsEnabled } from "./rounds.state";

const globalForScheduler = globalThis as typeof globalThis & {
	roundsScheduler?: ReturnType<typeof setInterval>;
};

/**
 * Automatic back-to-back checkpoint market rounds (PHIX_AUTO_ROUNDS_ENABLED).
 * Off by default; when off nothing is scheduled and nothing changes.
 */
export const startRoundsScheduler = () => {
	if (!isAutoRoundsEnabled()) return;

	if (globalForScheduler.roundsScheduler) return;

	let isRunning = false;

	const run = async () => {
		if (isRunning) return;

		isRunning = true;

		try {
			await processRounds();
		} catch (error) {
			console.error("[rounds] Scheduler failed", error);
		} finally {
			isRunning = false;
		}
	};

	globalForScheduler.roundsScheduler = setInterval(
		() => void run(),
		ROUNDS_CONFIG.tickMs,
	);

	console.info("[rounds] Scheduler started", ROUNDS_CONFIG);
};
