import { ROUNDS_CONFIG } from "./rounds.config";
import { isRoundsSchemaReady } from "./rounds.repository";
import { processRounds } from "./rounds.service";
import { isAutoRoundsEnabled } from "./rounds.state";

const globalForScheduler = globalThis as typeof globalThis & {
	roundsScheduler?: ReturnType<typeof setInterval>;
};

/**
 * Automatic back-to-back checkpoint market rounds. On by default; set
 * PHIX_AUTO_ROUNDS_ENABLED="false" to turn it off (then nothing is scheduled).
 *
 * On startup nothing happens for streams without recent interest: each tick
 * only considers streams with an interest signal inside the 30-minute window
 * (capped at 5), so old streams in the database never start rounds.
 */
export const startRoundsScheduler = () => {
	if (!isAutoRoundsEnabled()) {
		console.info("[rounds] Disabled (PHIX_AUTO_ROUNDS_ENABLED=false)");
		return;
	}

	if (globalForScheduler.roundsScheduler) return;

	let isRunning = false;
	let schemaReady = false;

	const stop = () => {
		clearInterval(globalForScheduler.roundsScheduler);
		globalForScheduler.roundsScheduler = undefined;
	};

	const run = async () => {
		if (isRunning) return;

		isRunning = true;

		try {
			if (!schemaReady) {
				schemaReady = await isRoundsSchemaReady();

				if (!schemaReady) {
					console.error(
						"[rounds] Not started: database migration 0013 (stream_rounds) has not been applied. Run `bun run db:migrate` and restart.",
					);
					stop();
					return;
				}
			}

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
