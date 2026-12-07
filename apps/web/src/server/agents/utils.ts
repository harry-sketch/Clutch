import type { IVideoFrame } from "@phix/shared";
import type { TObservation, TResolution } from "./schemas";
import type { phixState, TPhixState } from "./state";

interface IObservationWindow {
	windowStart: Date;
	windowEnd: Date;
	expectedFrames: number;
	usableFrames: number;
}

export const validateObservations = (
	observations: TObservation[],
	markets: TPhixState["observationMarkets"],
	frames: IVideoFrame[],
) => {
	const marketMap = new Map(markets.map((market) => [market.id, market]));

	const frameMap = new Map(frames.map((frame) => [frame.index, frame]));

	const observedMarketIds = new Set<string>();

	for (const observation of observations) {
		const market = marketMap.get(observation.marketId);

		if (!market) {
			throw new Error(`Invalid observation market: ${observation.marketId}`);
		}

		if (observedMarketIds.has(observation.marketId)) {
			throw new Error(`Duplicate observation: ${observation.marketId}`);
		}

		observedMarketIds.add(observation.marketId);

		const createdAt = market.createdAt.getTime();
		const expiresAt = market.expiresAt.getTime();

		if (
			observation.status === "confirmed" &&
			observation.frameRefs.length === 0
		) {
			throw new Error(`Confirmed observation has no evidence: ${market.id}`);
		}

		const supportsOutcome =
			observation.supportedOutcome === "YES" ||
			observation.supportedOutcome === "NO";

		if (supportsOutcome && observation.status !== "confirmed") {
			throw new Error(
				`Only confirmed observations can support an outcome: ${market.id}`,
			);
		}

		if (supportsOutcome && observation.eventAt === null) {
			throw new Error(
				`Outcome supporting observation requires an event timestamp: ${market.id}`,
			);
		}

		const referencedFrames = new Set<number>();

		for (const frameRef of observation.frameRefs) {
			const frame = frameMap.get(frameRef.index);

			if (!frame) {
				throw new Error(`Invalid frame reference: ${frameRef.index}`);
			}

			if (referencedFrames.has(frameRef.index)) {
				throw new Error(`Duplicate frame reference: ${frameRef.index}`);
			}

			referencedFrames.add(frameRef.index);

			if (frame.capturedAt !== frameRef.capturedAt) {
				throw new Error(`Frame timestamp mismatch: ${frameRef.index}`);
			}

			const capturedAt = Date.parse(frame.capturedAt);

			if (
				!Number.isFinite(capturedAt) ||
				capturedAt < createdAt ||
				capturedAt >= expiresAt
			) {
				throw new Error(
					`Frame outside market observation period: ${frameRef.index}`,
				);
			}
		}

		if (observation.eventAt !== null) {
			const eventAt = Date.parse(observation.eventAt);

			if (
				!Number.isFinite(eventAt) ||
				eventAt < createdAt ||
				eventAt >= expiresAt
			) {
				throw new Error(`Invalid event timestamp: ${market.id}`);
			}
		}

		if (
			(observation.status === "not_observed" ||
				observation.status === "not_assessable") &&
			observation.eventAt !== null
		) {
			throw new Error(`Unexpected event timestamp: ${market.id}`);
		}
	}

	for (const market of markets) {
		if (!observedMarketIds.has(market.id)) {
			throw new Error(`Missing observation for market: ${market.id}`);
		}
	}

	return observations;
};

export const calculateEvidenceCoverage = (
	createdAt: Date,
	expiresAt: Date,
	observations: IObservationWindow[],
) => {
	const start = createdAt.getTime();
	const end = expiresAt.getTime();

	const totalDuration = end - start;

	if (totalDuration <= 0) {
		throw new Error("Invalid market lifetime");
	}

	const windows = observations
		.map((observation) => ({
			start: Math.max(start, observation.windowStart.getTime()),
			end: Math.min(end, observation.windowEnd.getTime()),
		}))
		.filter((window) => window.end > window.start)
		.sort((a, b) => a.start - b.start);

	let coveredDuration = 0;
	let cursor = start;

	for (const window of windows) {
		const effectiveStart = Math.max(cursor, window.start);

		if (window.end > effectiveStart) {
			coveredDuration += window.end - effectiveStart;
			cursor = window.end;
		}
	}

	const expectedFrames = observations.reduce(
		(total, observation) => total + observation.expectedFrames,
		0,
	);

	const usableFrames = observations.reduce(
		(total, observation) => total + observation.usableFrames,
		0,
	);

	return {
		totalDurationSeconds: totalDuration / 1000,
		analyzedDurationSeconds: coveredDuration / 1000,
		missingDurationSeconds: (totalDuration - coveredDuration) / 1000,

		windowCoveragePercentage: (coveredDuration / totalDuration) * 100,

		expectedFrames,
		usableFrames,

		frameCoveragePercentage:
			expectedFrames > 0 ? (usableFrames / expectedFrames) * 100 : 0,
	};
};

export const validateResolution = (
	resolution: TResolution,
	state: Pick<
		typeof phixState.State,
		"resolutionMarket" | "marketObservations"
	>,
): TResolution => {
	const { resolutionMarket, marketObservations } = state;

	const needsReview = (reason: string): TResolution => ({
		outcome: "NEEDS_REVIEW",
		reasoning: reason,
		evidenceIds: [],
		uncertainty: resolution.uncertainty,
	});

	if (!resolutionMarket) {
		throw new Error("Resolution market is required");
	}

	const observations = marketObservations ?? [];

	const evidenceMap = new Map(
		observations.map((observation) => [observation.id, observation]),
	);

	const uniqueIds = new Set(resolution.evidenceIds);

	if (uniqueIds.size !== resolution.evidenceIds.length) {
		return needsReview("Duplicate evidence references.");
	}

	for (const id of uniqueIds) {
		const observation = evidenceMap.get(id);

		if (!observation || observation.marketId !== resolutionMarket.id) {
			return needsReview("Invalid evidence reference.");
		}
	}

	if (resolution.outcome === "NEEDS_REVIEW") {
		return resolution;
	}

	if (resolution.outcome !== "YES" && resolution.outcome !== "NO") {
		return needsReview(
			`${resolution.outcome} is not supported for automatic resolution.`,
		);
	}

	if (uniqueIds.size === 0) {
		return needsReview("No supporting evidence provided.");
	}

	const createdAt = resolutionMarket.createdAt.getTime();
	const expiresAt = resolutionMarket.expiresAt.getTime();

	const confirmedObservations = observations.filter(
		(observation) =>
			observation.marketId === resolutionMarket.id &&
			observation.status === "confirmed" &&
			observation.frameRefs.length > 0 &&
			observation.eventAt !== null &&
			observation.eventAt.getTime() >= createdAt &&
			observation.eventAt.getTime() < expiresAt,
	);

	const hasYesEvidence = confirmedObservations.some(
		(observation) => observation.supportedOutcome === "YES",
	);

	const hasNoEvidence = confirmedObservations.some(
		(observation) => observation.supportedOutcome === "NO",
	);

	if (hasYesEvidence && hasNoEvidence) {
		return needsReview("Conflicting confirmed YES and NO evidence.");
	}

	const hasConfirmedEvidence = confirmedObservations.some(
		(observation) =>
			uniqueIds.has(observation.id) &&
			observation.supportedOutcome === resolution.outcome,
	);

	if (!hasConfirmedEvidence) {
		return needsReview(
			`No confirmed ${resolution.outcome} evidence with valid event timing.`,
		);
	}

	return resolution;
};
