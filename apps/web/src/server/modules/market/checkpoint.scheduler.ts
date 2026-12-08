import { processDueCheckpoints } from "./checkpoint.service";

/**
 * Short tick so captures land inside the checkpoint window
 * (CHECKPOINT_WINDOW_MS). Due work is read from the database every tick,
 * so restarts and overlapping instances never lose or double-count work
 * (frame and viewer writes are idempotent).
 */
const CHECKPOINT_INTERVAL_MS = 5_000;

const globalForScheduler = globalThis as typeof globalThis & {
	checkpointScheduler?: ReturnType<typeof setInterval>;
};

export const startCheckpointScheduler = () => {
	if (globalForScheduler.checkpointScheduler) return;

	let isRunning = false;

	const run = async () => {
		if (isRunning) return;

		isRunning = true;

		try {
			await processDueCheckpoints();
		} catch (error) {
			console.error("[checkpoint] Scheduler failed", error);
		} finally {
			isRunning = false;
		}
	};

	globalForScheduler.checkpointScheduler = setInterval(
		() => void run(),
		CHECKPOINT_INTERVAL_MS,
	);

	console.info("[checkpoint] Scheduler started");
};
