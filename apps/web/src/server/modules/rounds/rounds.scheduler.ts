import { ROUNDS_CONFIG } from "./rounds.config";
import { isRoundsSchemaReady } from "./rounds.repository";
import { processRounds } from "./rounds.service";
import { isAutoRoundsEnabled } from "./rounds.state";

const globalForScheduler = globalThis as typeof globalThis & {
	roundsScheduler?: ReturnType<typeof setInterval>;
};

/**
 * Automatic back-to-back checkpoint market rounds. Off by default; set
 * PHIX_AUTO_ROUNDS_ENABLED="true" to turn it on (otherwise nothing is scheduled).
 *
 * On startup nothing happens for streams without recent interest: each tick
 * only considers streams with an interest signal inside the 30-minute window
 * (capped at 5), so old streams in the database never start rounds.
 */
const MIGRATION_MISSING =
	"[rounds] Database migration 0013 (stream_rounds, markets.round_id) has not been applied. Every market query needs it, whether or not rounds are enabled: run `bun run db:migrate` and restart.";

export const startRoundsScheduler = () => {
	if (!isAutoRoundsEnabled()) {
		console.info(
			'[rounds] Disabled (set PHIX_AUTO_ROUNDS_ENABLED="true" to enable)',
		);

		// The schema change is needed by this build regardless of the flag;
		// say so plainly instead of leaving only failing market queries.
		void isRoundsSchemaReady()
			.then((ready) => {
				if (!ready) console.error(MIGRATION_MISSING);
			})
			.catch((error: unknown) =>
				console.error("[rounds] Schema check failed", error),
			);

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
					console.error(`${MIGRATION_MISSING} Automatic rounds not started.`);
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
