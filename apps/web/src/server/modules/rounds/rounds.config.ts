/**
 * Defaults for automatic checkpoint market rounds (PHIX_AUTO_ROUNDS_ENABLED).
 *
 * Pure module (no env, database or network imports) so the round logic can be
 * checked by `scripts/verify-rounds-logic.ts`.
 */
import {
	CHECKPOINT_OBSERVE_DELAY_SECS,
	CHECKPOINT_TRADING_DURATION_SECS,
	CHECKPOINT_WINDOW_MS,
	VIEWER_GROWTH_THRESHOLD_BPS,
} from "../market/checkpoint";

export const ROUNDS_CONFIG = {
	/** Viewer market target: baseline × (1 + 5%), rounded up. */
	viewerGrowthThresholdBps: VIEWER_GROWTH_THRESHOLD_BPS,

	/** Visual (scoreboard/HUD) markets created per round, at most. */
	maxVisualMarketsPerRound: 2,

	/** Streams that get rounds at the same time. */
	maxTrackedStreams: 5,

	/**
	 * A stream keeps getting rounds while it had interest this recently:
	 * a trade on one of its markets, extension chat/video ingestion, or a
	 * manually generated market.
	 */
	interestWindowMs: 30 * 60 * 1000,

	/** Consecutive visual attempts with 0 markets before backing off. */
	emptyVisualRoundsBeforeBackoff: 2,

	/** While backed off, visual generation is retried this often. */
	visualRetryMs: 30 * 60 * 1000,

	/**
	 * Server wallet minimums; below either, no round markets are created.
	 * Checked against the balance minus the worst-case spend of rounds already
	 * being created, so a burst of rounds (e.g. right after a deploy) cannot
	 * overdraw the wallet.
	 */
	minWalletSol: 0.2,
	minWalletMockUsdc: 40,

	/** Liquidity each market deposits (prepareMarketParams). */
	depositUsdcPerMarket: 10,

	/** On-chain rent + fees per market (measured ~0.028 SOL on Devnet). */
	estimatedSolPerMarket: 0.03,

	/**
	 * All markets of a round are created with on-chain durations that end at
	 * the same second, so one capture settles every market of the round.
	 * Markets created within this many seconds of the first share its end time
	 * (the trading window is up to this much longer than the 540s minimum).
	 */
	creationAlignBudgetSecs: 20,

	/**
	 * Round N+1 reuses round N's checkpoint capture only if it starts this soon
	 * after the checkpoint (the capture must land inside the
	 * CHECKPOINT_WINDOW_MS evidence window); later, it starts fresh.
	 */
	chainStartCutoffMs: 12_000,

	/**
	 * The checkpoint scheduler leaves round markets to the rounds scheduler for
	 * this long after their checkpoint (just over one rounds tick), then
	 * captures them itself as a fallback unless the rounds capture is under way.
	 */
	checkpointHandoffMs: 6_000,

	/** A stream found offline is not retried (nor counted toward the cap) for this long. */
	offlineRetryMs: 2 * 60 * 1000,

	/** Retry delay after a failed capture while the chained window is still open. */
	chainedRetryMs: 5_000,

	/** How often the server wallet balance is re-read. */
	walletCheckIntervalMs: 60_000,

	/** Scheduler tick. Short so a chained round starts inside the checkpoint window. */
	tickMs: 5_000,

	/** Baseline frames captured at each round start (and kept as checkpoint evidence). */
	baselineFrameCount: 2,

	/** Recent visual questions shown to the generator and never repeated (as on the manual path). */
	recentVisualHistory: 6,

	/** Rounds read to evaluate the visual back-off. */
	backoffHistoryLimit: 20,
} as const;

export type TRoundsConfig = typeof ROUNDS_CONFIG;

/**
 * PHIX_AUTO_ROUNDS_ENABLED is on by default: only the explicit string "false"
 * turns it off. Comparing against "false" (not "true") keeps the default even
 * when env validation, and so the zod default, is skipped.
 */
export const isAutoRoundsFlagOn = (value: string | undefined) =>
	value !== "false";

/** Nominal round length: trading window + gap to the checkpoint (10 minutes). */
export const NOMINAL_ROUND_MS =
	(CHECKPOINT_TRADING_DURATION_SECS + CHECKPOINT_OBSERVE_DELAY_SECS) * 1000;

// A chained round's capture must still be inside the previous checkpoint window.
if (ROUNDS_CONFIG.chainStartCutoffMs >= CHECKPOINT_WINDOW_MS) {
	throw new Error(
		"chainStartCutoffMs must be shorter than the checkpoint window",
	);
}
