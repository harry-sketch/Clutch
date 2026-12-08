/**
 * Pure rules for automatic checkpoint market rounds. No database, env or
 * network imports: exercised by `scripts/verify-rounds-logic.ts`.
 *
 * Round timeline (per tracked stream):
 *
 *   round N   startsAt ── capture (baseline) ── markets created ── trading closes ── checkpoint
 *   round N+1                                                                       startsAt = N's checkpoint
 *
 * Round N's checkpoint capture settles round N and is round N+1's baseline.
 */
import {
	CHECKPOINT_TRADING_DURATION_SECS,
	pickVisualDraft,
} from "../market/checkpoint";
import {
	NOMINAL_ROUND_MS,
	ROUNDS_CONFIG,
	type TRoundsConfig,
} from "./rounds.config";

export type TRoundSummary = {
	id: string;
	roundNumber: number;
	startsAt: Date;
	/** Latest checkpoint among the round's markets; null until one exists. */
	observeAt: Date | null;
};

/**
 * The moment a round ends and the next one may start: its markets' checkpoint,
 * or (when it created no market, or is still being created) the nominal
 * 10 minutes after its start. Using the nominal length for a round still
 * being created keeps a second round from starting on top of it.
 */
export const roundCheckpoint = (round: TRoundSummary) =>
	round.observeAt ?? new Date(round.startsAt.getTime() + NOMINAL_ROUND_MS);

export type TRoundPlan =
	| { kind: "wait"; until: Date }
	| {
			kind: "chained";
			roundNumber: number;
			startsAt: Date;
			previousRoundId: string;
	  }
	| { kind: "fresh"; roundNumber: number; startsAt: Date };

/**
 * What to do for a tracked stream right now, from its latest round alone
 * (so the decision is identical after a restart).
 *
 * - no round yet: start round 1 now with a fresh baseline;
 * - before the latest round's checkpoint: wait;
 * - at the checkpoint (up to `chainStartCutoffMs` after it): start the next
 *   round, slot = that checkpoint, baseline = the checkpoint capture;
 * - later (a gap: stream was offline, uninterested, wallet low, restart):
 *   start the next round now with a fresh baseline.
 *
 * The next round number is always latest + 1, and (stream, round number) is
 * unique in the database, so concurrent planners can never create two rounds
 * for the same slot.
 */
export const planNextRound = (
	latest: TRoundSummary | null,
	now: Date,
	config: Pick<TRoundsConfig, "chainStartCutoffMs"> = ROUNDS_CONFIG,
): TRoundPlan => {
	if (!latest) {
		return { kind: "fresh", roundNumber: 1, startsAt: now };
	}

	const checkpoint = roundCheckpoint(latest);

	if (now.getTime() < checkpoint.getTime()) {
		return { kind: "wait", until: checkpoint };
	}

	if (now.getTime() <= checkpoint.getTime() + config.chainStartCutoffMs) {
		return {
			kind: "chained",
			roundNumber: latest.roundNumber + 1,
			startsAt: checkpoint,
			previousRoundId: latest.id,
		};
	}

	return { kind: "fresh", roundNumber: latest.roundNumber + 1, startsAt: now };
};

export type TVisualAttempt = {
	startsAt: Date;
	visualAttempted: boolean;
	visualMarketCount: number;
};

/**
 * Visual generation back-off. After `emptyVisualRoundsBeforeBackoff`
 * consecutive attempts that produced no visual market, only retry every
 * `visualRetryMs` until one succeeds. Rounds that did not attempt visual
 * generation (backed off, capture failed) are ignored.
 *
 * @param history the stream's rounds, newest first
 */
export const shouldAttemptVisual = (
	history: TVisualAttempt[],
	now: Date,
	config: Pick<
		TRoundsConfig,
		"emptyVisualRoundsBeforeBackoff" | "visualRetryMs"
	> = ROUNDS_CONFIG,
) => {
	let consecutiveEmpty = 0;
	let lastAttemptAt: Date | null = null;

	for (const round of history) {
		if (!round.visualAttempted) continue;

		lastAttemptAt ??= round.startsAt;

		if (round.visualMarketCount > 0) break;

		consecutiveEmpty += 1;
	}

	if (consecutiveEmpty < config.emptyVisualRoundsBeforeBackoff) return true;

	if (!lastAttemptAt) return true;

	return now.getTime() - lastAttemptAt.getTime() >= config.visualRetryMs;
};

export type TInterestCandidate = {
	streamId: string;
	lastInterestAt: Date;
};

/**
 * Streams that get rounds: interest within the window, not recently found
 * offline, at most `maxTrackedStreams`. When more qualify, the most recent
 * interest wins (the stream whose interest is oldest is dropped first), so a
 * newly opened stream is never locked out by an abandoned one.
 */
export const selectTrackedStreams = <T extends TInterestCandidate>(
	candidates: T[],
	now: Date,
	offlineStreamIds: ReadonlySet<string>,
	config: Pick<
		TRoundsConfig,
		"interestWindowMs" | "maxTrackedStreams"
	> = ROUNDS_CONFIG,
): T[] => {
	const since = now.getTime() - config.interestWindowMs;

	return candidates
		.filter(
			(candidate) =>
				candidate.lastInterestAt.getTime() >= since &&
				!offlineStreamIds.has(candidate.streamId),
		)
		.sort(
			(a, b) =>
				b.lastInterestAt.getTime() - a.lastInterestAt.getTime() ||
				a.streamId.localeCompare(b.streamId),
		)
		.slice(0, config.maxTrackedStreams);
};

/**
 * Liveness before the server funds markets, from trusted evidence only: the
 * YouTube Data API reading (authoritative either way) or a frame the server
 * captured itself. Frames uploaded by an extension are never proof of
 * liveness (they are only baseline material), so a client cannot keep an
 * offline stream spending liquidity.
 */
export const isStreamLive = ({
	viewerStatus,
	serverFramesCaptured,
}: {
	viewerStatus: "live" | "not_live" | "unavailable" | "skipped";
	serverFramesCaptured: boolean;
}) => {
	if (viewerStatus === "live") return true;
	if (viewerStatus === "not_live") return false;

	return serverFramesCaptured;
};

/** Shared on-chain end time (unix seconds) for every market of a round. */
export const roundTradingEndSecs = (
	creationStartSecs: number,
	config: Pick<TRoundsConfig, "creationAlignBudgetSecs"> = ROUNDS_CONFIG,
) =>
	creationStartSecs +
	CHECKPOINT_TRADING_DURATION_SECS +
	config.creationAlignBudgetSecs;

/**
 * Duration for a market created at `nowSecs` so that it ends at the round's
 * shared end time; never below the verified pm-AMM minimum.
 */
export const alignedDurationSecs = (targetEndSecs: number, nowSecs: number) =>
	Math.max(CHECKPOINT_TRADING_DURATION_SECS, targetEndSecs - nowSecs);

/**
 * Duration that still ends exactly at the round's shared end time, or null
 * when creation ran past the alignment budget: such a market would end later
 * than the others and need a capture of its own, so it is not created.
 */
export const remainingAlignedDurationSecs = (
	targetEndSecs: number,
	nowSecs: number,
) => {
	const remaining = targetEndSecs - nowSecs;

	return remaining >= CHECKPOINT_TRADING_DURATION_SECS ? remaining : null;
};

export type TCheckpointEvidenceKind = "viewer" | "frames";

/**
 * True when the checkpoint scheduler should leave a round market's
 * checkpoint to the rounds scheduler (whose next-round capture is also this
 * round's evidence). Ownership is per evidence kind: a viewer read that has
 * finished (recorded or failed) hands viewer markets back at once, even
 * while a slow frame capture is still running, and everything is handed
 * back `checkpointHandoffMs` after the checkpoint unless that kind's
 * capture is under way.
 */
export const isCheckpointLeftToRounds = (
	market: {
		roundId: string | null;
		observeAt: Date | null;
		marketType: string;
	},
	now: Date,
	deps: {
		enabled: boolean;
		isCapturing: (roundId: string, kind: TCheckpointEvidenceKind) => boolean;
	},
	config: Pick<TRoundsConfig, "checkpointHandoffMs"> = ROUNDS_CONFIG,
) => {
	if (!market.roundId || !market.observeAt || !deps.enabled) return false;

	const kind: TCheckpointEvidenceKind =
		market.marketType === "viewer_count" ? "viewer" : "frames";

	return (
		deps.isCapturing(market.roundId, kind) ||
		now.getTime() < market.observeAt.getTime() + config.checkpointHandoffMs
	);
};

/** Worst-case spend of one round: 1 viewer market + the maximum visual markets. */
export const roundWorstCaseCost = (
	config: Pick<
		TRoundsConfig,
		| "maxVisualMarketsPerRound"
		| "depositUsdcPerMarket"
		| "estimatedSolPerMarket"
	> = ROUNDS_CONFIG,
) => {
	const marketCount = 1 + config.maxVisualMarketsPerRound;

	return {
		sol: marketCount * config.estimatedSolPerMarket,
		mockUSDC: marketCount * config.depositUsdcPerMarket,
	};
};

/**
 * True when the wallet can pay for one more round: the balance, minus what
 * rounds already being created may still spend and minus this round's own
 * worst-case spend, stays at or above both minimums.
 */
export const isWalletFunded = (
	balance: { sol: number; mockUSDC: number },
	reservedRounds = 0,
	config: Pick<
		TRoundsConfig,
		| "minWalletSol"
		| "minWalletMockUsdc"
		| "maxVisualMarketsPerRound"
		| "depositUsdcPerMarket"
		| "estimatedSolPerMarket"
	> = ROUNDS_CONFIG,
) => {
	const cost = roundWorstCaseCost(config);

	// Reserved rounds plus the one being admitted.
	const rounds = reservedRounds + 1;

	return (
		balance.sol - rounds * cost.sol >= config.minWalletSol &&
		balance.mockUSDC - rounds * cost.mockUSDC >= config.minWalletMockUsdc
	);
};

/**
 * Up to `max` visual drafts for a round, best first (the model ranks them),
 * never repeating one of the stream's recent visual questions or each other
 * (same comparison as the manual path's `pickVisualDraft`).
 */
export const pickRoundVisualDrafts = <T extends { question: string }>(
	drafts: T[],
	recentQuestions: string[],
	max: number = ROUNDS_CONFIG.maxVisualMarketsPerRound,
) => {
	const chosen: T[] = [];
	let pool = drafts;

	while (chosen.length < max) {
		const next = pickVisualDraft(pool, [
			...recentQuestions,
			...chosen.map((draft) => draft.question),
		]);

		if (!next) break;

		chosen.push(next);
		pool = pool.filter((draft) => draft !== next);
	}

	return chosen;
};
