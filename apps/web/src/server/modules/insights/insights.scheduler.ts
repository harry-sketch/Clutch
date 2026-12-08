import { env } from "../../../env";
import { processActiveStreams } from "../chat/chat.repository";
import { isAutoRoundsEnabled } from "../rounds/rounds.state";

const INSIGHTS_INTERVAL_MS = 60_000;

const globalForScheduler = globalThis as typeof globalThis & {
	insightsScheduler?: ReturnType<typeof setInterval>;
};

export const startInsightsScheduler = () => {
	if (env.PHIX_AUTO_INSIGHTS_ENABLED !== "true") return;

	if (globalForScheduler.insightsScheduler) return;

	let isRunning = false;

	const run = async () => {
		if (isRunning) return;

		isRunning = true;

		try {
			await processActiveStreams();
		} catch (error) {
			console.error("[insights] Scheduler failed", error);
		} finally {
			isRunning = false;
		}
	};

	globalForScheduler.insightsScheduler = setInterval(
		() => void run(),
		INSIGHTS_INTERVAL_MS,
	);

	console.info("[insights] Scheduler started");

	// With automatic rounds on, this scheduler refreshes chat insights only;
	// rounds own automatic market creation (see autoGenerateInsights).
	if (isAutoRoundsEnabled()) {
		console.info(
			"[insights] Chat insights only: automatic rounds create the markets",
		);
	}
};
