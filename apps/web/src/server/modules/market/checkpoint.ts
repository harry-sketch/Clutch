/**
 * Checkpoint market timing and deterministic resolution rules.
 *
 * Pure module: no database, env or network imports, so it can be exercised
 * directly by `scripts/verify-checkpoint-logic.ts`.
 *
 * Timeline for every checkpoint market (T0 = on-chain creation):
 *
 *   T0            baseline captured, market created
 *   T0 + 9m       trading closes (on-chain `endTs`, stored as `expiresAt`)
 *   T0 + 10m      checkpoint (`observeAt`): the single moment the market asks about
 *   observeAt .. observeAt + CHECKPOINT_WINDOW_MS
 *                 only evidence captured inside this window may resolve the market
 *   observeAt + CHECKPOINT_RESOLUTION_GRACE_MS
 *                 resolution recommendation is generated
 */

/**
 * On-chain market duration (trading window). Verified on Devnet: pm-AMM
 * accepts 540s (rejects 60s with `InvalidDuration`).
 */
export const CHECKPOINT_TRADING_DURATION_SECS = 540;

/** Gap between trading close and the checkpoint. */
export const CHECKPOINT_OBSERVE_DELAY_SECS = 60;

/** Evidence tolerance window after `observeAt`. */
export const CHECKPOINT_WINDOW_MS = 20_000;

/**
 * Wait after `observeAt` before resolving, so late extension batches (30s
 * windows) covering the checkpoint have time to arrive and be stored.
 */
export const CHECKPOINT_RESOLUTION_GRACE_MS = 90_000;

/**
 * Viewer markets ask whether concurrent viewers grow by at least this much
 * between creation and the checkpoint, in basis points (500 = +5%).
 * A small threshold keeps the market near even odds; raise it for harder markets.
 */
export const VIEWER_GROWTH_THRESHOLD_BPS = 500;

/** Most in-window frames judged for a visual checkpoint. */
export const MAX_CHECKPOINT_EVIDENCE_FRAMES = 3;

/** Viewer markets are skipped below this baseline (counts are too noisy). */
export const MIN_BASELINE_VIEWERS = 10;

export type TMarketType = "legacy" | "visual_checkpoint" | "viewer_count";

export const isCheckpointMarketType = (
	marketType: TMarketType,
): marketType is "visual_checkpoint" | "viewer_count" =>
	marketType !== "legacy";

/** Checkpoint derived from the authoritative on-chain trading close. */
export const computeObserveAt = (tradingClosesAt: Date) =>
	new Date(tradingClosesAt.getTime() + CHECKPOINT_OBSERVE_DELAY_SECS * 1000);

export const checkpointWindow = (observeAt: Date) => ({
	start: observeAt,
	end: new Date(observeAt.getTime() + CHECKPOINT_WINDOW_MS),
});

export const isWithinCheckpointWindow = (capturedAt: Date, observeAt: Date) => {
	const time = capturedAt.getTime();
	const { start, end } = checkpointWindow(observeAt);

	return (
		Number.isFinite(time) && time >= start.getTime() && time <= end.getTime()
	);
};

/** True while evidence for the checkpoint can still be collected. */
export const isCheckpointCaptureDue = (observeAt: Date, now: Date) => {
	const { start, end } = checkpointWindow(observeAt);

	return now.getTime() >= start.getTime() && now.getTime() <= end.getTime();
};

export const checkpointResolutionEligibleAt = (observeAt: Date) =>
	new Date(observeAt.getTime() + CHECKPOINT_RESOLUTION_GRACE_MS);

type TTimedMarket = {
	marketType: TMarketType;
	expiresAt: Date;
	observeAt: Date | null;
};

/**
 * The moment after which nothing more can happen to the market except
 * resolution: trading close for legacy markets, the checkpoint otherwise.
 */
export const marketDecisionTime = (market: TTimedMarket) =>
	isCheckpointMarketType(market.marketType) && market.observeAt
		? market.observeAt
		: market.expiresAt;

/**
 * A market is "open" for the one-open-market-per-stream guard until it is
 * resolved or its decision time has passed.
 */
export const isMarketOpen = (
	market: TTimedMarket & { status: "active" | "expired" | "resolved" },
	now: Date,
) => market.status === "active" && marketDecisionTime(market) > now;

/**
 * Which checkpoint market types a stream may open right now: at most one open
 * market per type. An open legacy market blocks both, as it always did.
 */
export const freeCheckpointSlots = (
	markets: (TTimedMarket & { status: "active" | "expired" | "resolved" })[],
	now: Date,
) => {
	const open = new Set(
		markets
			.filter((market) => isMarketOpen(market, now))
			.map((market) => market.marketType),
	);
	const legacy = open.has("legacy");

	return {
		visual: !legacy && !open.has("visual_checkpoint"),
		viewer: !legacy && !open.has("viewer_count"),
	};
};

/** Integer ceil of baseline × (1 + threshold); always strictly above baseline. */
export const computeViewerTarget = (
	baselineViewers: number,
	thresholdBps: number = VIEWER_GROWTH_THRESHOLD_BPS,
) => {
	if (!Number.isInteger(baselineViewers) || baselineViewers < 0) {
		throw new Error("Invalid baseline viewer count");
	}

	if (!Number.isInteger(thresholdBps) || thresholdBps <= 0) {
		throw new Error("Invalid viewer growth threshold");
	}

	const scaled = baselineViewers * (10_000 + thresholdBps);
	const target = Math.floor((scaled + 9_999) / 10_000);

	return Math.max(baselineViewers + 1, target);
};

export type TCheckpointOutcome = "YES" | "NO" | "NEEDS_REVIEW";

/**
 * Deterministic viewer market resolution. A missing reading, or one taken
 * outside the checkpoint window, is never treated as NO.
 */
export const resolveViewerOutcome = ({
	targetViewers,
	observedViewers,
	observedAt,
	observeAt,
}: {
	targetViewers: number;
	observedViewers: number | null;
	observedAt: Date | null;
	observeAt: Date;
}): { outcome: TCheckpointOutcome; reasoning: string } => {
	if (observedViewers === null || observedAt === null) {
		return {
			outcome: "NEEDS_REVIEW",
			reasoning:
				"No concurrent viewer reading was recorded at the checkpoint (YouTube Data API unavailable, stream offline or capture missed).",
		};
	}

	if (!isWithinCheckpointWindow(observedAt, observeAt)) {
		return {
			outcome: "NEEDS_REVIEW",
			reasoning: `The viewer reading was taken at ${observedAt.toISOString()}, outside the checkpoint window.`,
		};
	}

	if (observedViewers >= targetViewers) {
		return {
			outcome: "YES",
			reasoning: `YouTube reported ${observedViewers} concurrent viewers at the checkpoint, meeting the target of ${targetViewers}.`,
		};
	}

	return {
		outcome: "NO",
		reasoning: `YouTube reported ${observedViewers} concurrent viewers at the checkpoint, below the target of ${targetViewers}.`,
	};
};

const formatCount = (value: number) => value.toLocaleString("en-US");

export const buildViewerMarket = (
	baselineViewers: number,
	thresholdBps: number = VIEWER_GROWTH_THRESHOLD_BPS,
) => {
	const targetViewers = computeViewerTarget(baselineViewers, thresholdBps);
	const target = formatCount(targetViewers);
	const percent = thresholdBps / 100;

	return {
		targetViewers,
		// Draft wording: the exact observation time only exists once the market
		// is on-chain, so `buildCheckpointMarketText` writes the final text.
		question: `At the 10-minute mark, will this stream have at least ${target} concurrent viewers?`,
		onChainName: `${target}+ viewers at 10 min?`,
		resolutionCriteria: `Resolves YES if the YouTube Data API reports at least ${target} concurrent viewers for this live stream. Resolves NO if it reports fewer. The count was ${formatCount(baselineViewers)} when the market opened; the target is +${percent}%.`,
		resolutionSource:
			"YouTube Data API v3 liveStreamingDetails.concurrentViewers, read server-side inside the evidence window",
	};
};

const OBSERVATION_TIME_ZONE = "Asia/Kolkata";
const OBSERVATION_TIME_ZONE_LABEL = "IST";

const observationTimeFormatter = new Intl.DateTimeFormat("en-US", {
	timeZone: OBSERVATION_TIME_ZONE,
	hourCycle: "h12",
	hour: "numeric",
	minute: "2-digit",
	second: "2-digit",
	month: "long",
	day: "numeric",
	year: "numeric",
});

/**
 * Exact, timezone-explicit timestamp for market text, e.g.
 * "10:09:35 PM IST on December 8, 2026". Independent of the server timezone;
 * sub-second precision is kept rather than dropped.
 */
export const formatObservationTime = (date: Date) => {
	const parts = Object.fromEntries(
		observationTimeFormatter
			.formatToParts(date)
			.map((part) => [part.type, part.value]),
	);
	const ms = date.getUTCMilliseconds();
	const seconds =
		ms === 0 ? parts.second : `${parts.second}.${String(ms).padStart(3, "0")}`;

	return `${parts.hour}:${parts.minute}:${seconds} ${parts.dayPeriod} ${OBSERVATION_TIME_ZONE_LABEL} on ${parts.month} ${parts.day}, ${parts.year}`;
};

const DRAFT_QUESTION = /^at the 10-minute mark,?\s+will\s+([^?\s].*?)[?\s]*$/is;
const RELATIVE_CHECKPOINT = /the 10-minute (?:mark|checkpoint)/gi;

/**
 * Draft questions read "At the 10-minute mark, will <state>?". Returns the
 * <state> clause, or null when the draft does not have that shape.
 */
export const parseCheckpointDraftQuestion = (question: string) =>
	question.trim().match(DRAFT_QUESTION)?.[1]?.trim() || null;

const OBSERVATION_TIME_SUFFIX =
	/\s+at \d{1,2}:\d{2}:\d{2}(?:\.\d+)? [AP]M [A-Z]+ on [A-Za-z]+ \d{1,2}, \d{4}(?=\?*\s*$)/;

/** A stored question without its observation timestamp ("Will X?"). */
export const stripObservationTime = (question: string) =>
	question.trim().replace(OBSERVATION_TIME_SUFFIX, "");

/** Comparison key that ignores the timestamp, draft prefix, case and punctuation. */
const questionKey = (question: string) =>
	(parseCheckpointDraftQuestion(question) ?? stripObservationTime(question))
		.toLowerCase()
		.replace(/^will\s+/, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();

/**
 * First draft (the model ranks best first) that does not repeat one of the
 * stream's recent visual questions. Null when every draft is a repeat.
 */
export const pickVisualDraft = <T extends { question: string }>(
	drafts: T[],
	recentQuestions: string[],
) => {
	const recent = new Set(recentQuestions.map(questionKey));

	return (
		drafts.find((draft) => !recent.has(questionKey(draft.question))) ?? null
	);
};

/**
 * One generation cycle creates at most one visual and one viewer market, and
 * never a type that already has an open market on the stream.
 * A source that is unavailable yields no market of that type: no frames means
 * no visual market, and a missing viewer count is never read as zero.
 */
export const planCheckpointMarkets = <T extends { question: string }>({
	drafts,
	hasBaselineFrames,
	recentVisualQuestions,
	viewers,
	slots = { visual: true, viewer: true },
}: {
	drafts: T[];
	hasBaselineFrames: boolean;
	recentVisualQuestions: string[];
	/** Live concurrent viewers, or null when no valid reading exists. */
	viewers: number | null;
	/** Types with no open market on the stream (see `freeCheckpointSlots`). */
	slots?: { visual: boolean; viewer: boolean };
}) => ({
	visual:
		slots.visual && hasBaselineFrames
			? pickVisualDraft(drafts, recentVisualQuestions)
			: null,
	viewer:
		slots.viewer && viewers !== null && viewers >= MIN_BASELINE_VIEWERS
			? buildViewerMarket(viewers)
			: null,
});

/**
 * Final question and resolution criteria for a checkpoint market. Every
 * timestamp is formatted from the one `observeAt` that is persisted and that
 * drives checkpoint capture, so the text can never disagree with the schedule.
 */
export const buildCheckpointMarketText = (
	draft: {
		marketType: "visual_checkpoint" | "viewer_count";
		question: string;
		resolutionCriteria: string;
	},
	observeAt: Date,
) => {
	const { start, end } = checkpointWindow(observeAt);
	const at = formatObservationTime(start);
	const state = parseCheckpointDraftQuestion(draft.question);
	const exact = "the scheduled observation time";

	const window = `Scheduled observation time: ${at}. Evidence window: ${at} to ${formatObservationTime(end)}, inclusive (${CHECKPOINT_WINDOW_MS / 1000} seconds).`;

	const rules =
		draft.marketType === "viewer_count"
			? "Only a YouTube Data API reading taken inside this window counts; the first successful reading is used. The reading may be taken after the scheduled observation time; its actual time is recorded and shown with the resolution. If no reading is taken inside the window, the market goes to manual review."
			: `Only screenshots captured inside this window count. Server-captured screenshots are used when any exist; screenshots uploaded by the viewer extension are a fallback only when no server screenshot exists, and a resolution based on them requires manual approval. At most the ${MAX_CHECKPOINT_EVIDENCE_FRAMES} earliest qualifying screenshots are judged. A screenshot may be captured after the scheduled observation time; its actual capture time is recorded and shown with the resolution. If no screenshot was captured inside the window, the market goes to manual review.`;

	return {
		question: state
			? `Will ${state} at ${at}?`
			: `${draft.question
					.trim()
					.replace(RELATIVE_CHECKPOINT, exact)
					.replace(/[?\s]+$/, "")} at ${at}?`,
		resolutionCriteria: `${draft.resolutionCriteria.trim().replace(RELATIVE_CHECKPOINT, exact)} ${window} ${rules}`,
	};
};

type TCheckpointFrame = {
	id: string;
	capturedAt: Date;
};

export type TVisualCheckpointVerdict = {
	/** False when the screenshot does not clearly show the subject the question names. */
	subjectIdentified: boolean;
	/**
	 * True only when the criteria explicitly define NO by the subject's absence
	 * and a clear, complete frame positively shows that absence.
	 */
	absenceProven: boolean;
	outcome: "YES" | "NO" | "CANNOT_DETERMINE";
	frameIds: string[];
	reasoning: string;
	uncertainty: string;
};

/**
 * Strict validation of a vision verdict for a visual checkpoint market.
 * CANNOT_DETERMINE (or any invalid evidence) becomes NEEDS_REVIEW, never NO.
 */
export const validateVisualCheckpointVerdict = (
	verdict: TVisualCheckpointVerdict,
	frames: TCheckpointFrame[],
	observeAt: Date,
): {
	outcome: TCheckpointOutcome;
	reasoning: string;
	uncertainty: string;
	evidenceIds: string[];
} => {
	const needsReview = (reason: string) => ({
		outcome: "NEEDS_REVIEW" as const,
		reasoning: reason,
		uncertainty: verdict.uncertainty,
		evidenceIds: [],
	});

	// Evidence of absence may only ever support NO; an unidentified subject
	// otherwise stays unresolved (absence of evidence is not a NO).
	const provenAbsenceNo = verdict.absenceProven && verdict.outcome === "NO";

	if (!verdict.subjectIdentified && !provenAbsenceNo) {
		return needsReview(
			`The checkpoint frame does not clearly show the subject the question names: ${verdict.reasoning}`,
		);
	}

	if (verdict.outcome === "CANNOT_DETERMINE") {
		return needsReview(
			`The checkpoint frame could not determine the outcome: ${verdict.reasoning}`,
		);
	}

	const uniqueIds = new Set(verdict.frameIds);

	if (uniqueIds.size === 0) {
		return needsReview("No checkpoint frame was cited as evidence.");
	}

	if (uniqueIds.size !== verdict.frameIds.length) {
		return needsReview("Duplicate checkpoint frame references.");
	}

	const frameMap = new Map(frames.map((frame) => [frame.id, frame]));

	for (const id of uniqueIds) {
		const frame = frameMap.get(id);

		if (!frame) {
			return needsReview("Invalid checkpoint frame reference.");
		}

		if (!isWithinCheckpointWindow(frame.capturedAt, observeAt)) {
			return needsReview("Cited frame is outside the checkpoint window.");
		}
	}

	return {
		outcome: verdict.outcome,
		reasoning: verdict.reasoning,
		uncertainty: verdict.uncertainty,
		evidenceIds: [...uniqueIds],
	};
};

/**
 * Picks the evidence frames for a checkpoint: server-captured frames inside the
 * window win; extension frames are a fallback only when no server frame exists.
 */
export const selectCheckpointEvidenceFrames = <
	T extends TCheckpointFrame & { source: "server" | "extension" },
>(
	frames: T[],
	observeAt: Date,
	maxFrames = MAX_CHECKPOINT_EVIDENCE_FRAMES,
) => {
	const inWindow = frames
		.filter((frame) => isWithinCheckpointWindow(frame.capturedAt, observeAt))
		.sort((a, b) => a.capturedAt.getTime() - b.capturedAt.getTime());

	const server = inWindow.filter((frame) => frame.source === "server");
	const chosen = server.length > 0 ? server : inWindow;

	return chosen.slice(0, maxFrames);
};

/**
 * Frames shown on the resolution page: every stored baseline frame (what the
 * market generator saw) plus a capped set of checkpoint frames, cited first.
 */
export const selectResolutionDetailFrames = <T extends { id: string }>(
	baselineFrames: T[],
	checkpointFrames: T[],
	evidenceIds: Set<string>,
	maxCheckpointFrames = 3,
) => {
	const cited = checkpointFrames.filter((frame) => evidenceIds.has(frame.id));

	return [
		...baselineFrames,
		...(cited.length > 0 ? cited : checkpointFrames).slice(
			0,
			maxCheckpointFrames,
		),
	];
};

/**
 * Extension frames arrive through a public, unauthenticated endpoint, so a
 * resolution backed only by them is recommended but left for manual approval.
 */
export const AUTO_APPROVE_EXTENSION_EVIDENCE = false;

/** Re-check, at approval time, that a visual resolution cites valid frames. */
export const isVisualEvidenceAutoApprovable = (
	evidenceIds: string[],
	frames: (TCheckpointFrame & { source: "server" | "extension" })[],
	observeAt: Date,
) => {
	if (evidenceIds.length === 0) return false;

	const frameMap = new Map(frames.map((frame) => [frame.id, frame]));

	return evidenceIds.every((id) => {
		const frame = frameMap.get(id);

		return (
			frame !== undefined &&
			isWithinCheckpointWindow(frame.capturedAt, observeAt) &&
			(AUTO_APPROVE_EXTENSION_EVIDENCE || frame.source === "server")
		);
	});
};
