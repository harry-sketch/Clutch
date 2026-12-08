import type { IVideoObservationBatch } from "@phix/shared";
import { judgeCheckpointFrames } from "../../agents/nodes/checkpointResolutionNode";
import type { TResolution } from "../../agents/schemas";
import {
	getMarketFrameMetadata,
	getMarketFramesWithImages,
	getMarketsWithServerCheckpointFrame,
	insertMarketFrames,
} from "../capture/frame.repository";
import { captureLiveFrames, toDataUrl } from "../capture/frame-capture";
import { getConcurrentViewers } from "../capture/youtube-viewers";
import { ROUNDS_CONFIG } from "../rounds/rounds.config";
import {
	isAutoRoundsEnabled,
	isRoundCheckpointBeingCaptured,
} from "../rounds/rounds.state";
import {
	isVisualEvidenceAutoApprovable,
	isWithinCheckpointWindow,
	resolveViewerOutcome,
	selectCheckpointEvidenceFrames,
	validateVisualCheckpointVerdict,
} from "./checkpoint";
import {
	getDueCheckpointMarkets,
	getVisualCheckpointMarketsInRange,
	recordObservedViewers,
} from "./checkpoint.repository";

const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";
const MAX_EXTENSION_FRAMES_PER_MARKET = 2;

type TCheckpointMarket = {
	id: string;
	marketType: "legacy" | "visual_checkpoint" | "viewer_count";
	question: string;
	resolutionCriteria: string;
	observeAt: Date | null;
	targetViewers: number | null;
	observedViewers: number | null;
	observedViewersAt: Date | null;
};

const inFlightStreams = new Set<string>();
const inFlightViewerReads = new Set<string>();

const readCheckpointViewers = async (market: {
	id: string;
	identifier: string;
}) => {
	const reading = await getConcurrentViewers(market.identifier);

	if (reading.status !== "live") {
		console.warn("[checkpoint] Viewer reading unavailable", {
			marketId: market.id,
			reading,
		});
		return;
	}

	await recordObservedViewers(market.id, reading.viewers, reading.readAt);
};

const captureCheckpointForStream = async (
	stream: { streamId: string; platform: TDue["platform"]; identifier: string },
	markets: { id: string; observeAt: Date }[],
) => {
	if (inFlightStreams.has(stream.streamId)) return;

	inFlightStreams.add(stream.streamId);

	try {
		const capture = await captureLiveFrames({
			platform: stream.platform,
			identifier: stream.identifier,
			count: 1,
		});

		if (!capture.ok) return;

		const rows = markets.flatMap((market) =>
			capture.frames
				.filter((frame) =>
					isWithinCheckpointWindow(frame.capturedAt, market.observeAt),
				)
				.map((frame) => ({
					marketId: market.id,
					kind: "checkpoint" as const,
					source: "server" as const,
					capturedAt: frame.capturedAt,
					mimeType: frame.mimeType,
					imageBase64: frame.jpeg.toString("base64"),
				})),
		);

		await insertMarketFrames(rows);

		console.info("[checkpoint] Frame captured", {
			streamId: stream.streamId,
			markets: rows.map((row) => row.marketId),
		});
	} finally {
		inFlightStreams.delete(stream.streamId);
	}
};

type TDue = Awaited<ReturnType<typeof getDueCheckpointMarkets>>[number];

/**
 * Collects checkpoint evidence for every market whose checkpoint window is
 * open. Idempotent: work is derived from the database each tick, captures
 * retry on the next tick until a frame/reading exists or the window closes.
 */
/**
 * With automatic rounds, the next round's start captures a round's checkpoint
 * (one capture: evidence for this round, baseline for the next). This
 * scheduler steps in only as a fallback: when that capture is not under way
 * `checkpointHandoffMs` after the checkpoint (stream no longer tracked,
 * wallet low, ...).
 */
const isLeftToRounds = (
	market: { roundId: string | null; observeAt: Date | null },
	now: Date,
) => {
	if (!market.roundId || !market.observeAt || !isAutoRoundsEnabled()) {
		return false;
	}

	return (
		isRoundCheckpointBeingCaptured(market.roundId) ||
		now.getTime() <
			market.observeAt.getTime() + ROUNDS_CONFIG.checkpointHandoffMs
	);
};

export const processDueCheckpoints = async (now = new Date()) => {
	const due = (await getDueCheckpointMarkets(now)).filter(
		(market) => !isLeftToRounds(market, now),
	);

	if (due.length === 0) return;

	const viewerMarkets = due.filter(
		(market) =>
			market.marketType === "viewer_count" && market.observedViewers === null,
	);

	const visualMarkets = due.filter(
		(market): market is TDue & { observeAt: Date } =>
			market.marketType === "visual_checkpoint" && market.observeAt !== null,
	);

	const captured = await getMarketsWithServerCheckpointFrame(
		visualMarkets.map((market) => market.id),
	);

	const pendingByStream = new Map<string, (TDue & { observeAt: Date })[]>();

	for (const market of visualMarkets) {
		if (captured.has(market.id)) continue;

		const group = pendingByStream.get(market.streamId) ?? [];
		group.push(market);
		pendingByStream.set(market.streamId, group);
	}

	// Fire and forget: a slow capture for one stream must not delay the next
	// tick (and another stream's short checkpoint window). In-flight guards
	// prevent duplicate work; writes are idempotent anyway.
	for (const market of viewerMarkets) {
		if (inFlightViewerReads.has(market.id)) continue;

		inFlightViewerReads.add(market.id);

		void readCheckpointViewers(market)
			.catch((error: unknown) =>
				console.error("[checkpoint] Viewer reading failed", {
					marketId: market.id,
					error,
				}),
			)
			.finally(() => inFlightViewerReads.delete(market.id));
	}

	for (const group of pendingByStream.values()) {
		const [first] = group;

		if (!first) continue;

		void captureCheckpointForStream(
			{
				streamId: first.streamId,
				platform: first.platform,
				identifier: first.identifier,
			},
			group,
		).catch((error: unknown) =>
			console.error("[checkpoint] Frame capture failed", {
				streamId: first.streamId,
				error,
			}),
		);
	}
};

/**
 * Fallback evidence: keeps extension-uploaded frames that fall inside an open
 * checkpoint window. Bounded to a couple of frames per market.
 */
export const storeExtensionCheckpointFrames = async (
	streamId: string,
	batch: Pick<IVideoObservationBatch, "windowStart" | "windowEnd" | "frames">,
) => {
	const markets = await getVisualCheckpointMarketsInRange(
		streamId,
		new Date(batch.windowStart),
		new Date(batch.windowEnd),
	);

	const rows = markets.flatMap((market) => {
		const { observeAt } = market;

		if (!observeAt) return [];

		return batch.frames
			.filter(
				(frame) =>
					frame.dataUrl.startsWith(JPEG_DATA_URL_PREFIX) &&
					isWithinCheckpointWindow(new Date(frame.capturedAt), observeAt),
			)
			.slice(0, MAX_EXTENSION_FRAMES_PER_MARKET)
			.map((frame) => ({
				marketId: market.id,
				kind: "checkpoint" as const,
				source: "extension" as const,
				capturedAt: new Date(frame.capturedAt),
				mimeType: "image/jpeg",
				imageBase64: frame.dataUrl.slice(JPEG_DATA_URL_PREFIX.length),
			}));
	});

	await insertMarketFrames(rows);
};

const getCheckpointEvidence = async (marketId: string, observeAt: Date) => {
	const frames = await getMarketFrameMetadata(marketId, "checkpoint");

	return selectCheckpointEvidenceFrames(frames, observeAt);
};

/** Resolution recommendation for a checkpoint market. Never throws NO on missing evidence. */
export const generateCheckpointResolution = async (
	market: TCheckpointMarket,
): Promise<TResolution> => {
	const needsReview = (reasoning: string, uncertainty: string) => ({
		outcome: "NEEDS_REVIEW" as const,
		reasoning,
		evidenceIds: [],
		uncertainty,
	});

	if (!market.observeAt) {
		return needsReview(
			"Checkpoint market has no checkpoint time.",
			"Cannot evaluate.",
		);
	}

	if (market.marketType === "viewer_count") {
		if (market.targetViewers === null) {
			return needsReview(
				"Viewer market has no target viewer count.",
				"Cannot evaluate.",
			);
		}

		const result = resolveViewerOutcome({
			targetViewers: market.targetViewers,
			observedViewers: market.observedViewers,
			observedAt: market.observedViewersAt,
			observeAt: market.observeAt,
		});

		return {
			outcome: result.outcome,
			reasoning: result.reasoning,
			evidenceIds: [],
			uncertainty:
				result.outcome === "NEEDS_REVIEW"
					? "No valid checkpoint reading."
					: "YouTube concurrent viewer counts are approximate and may lag by a few seconds.",
		};
	}

	const evidence = await getCheckpointEvidence(market.id, market.observeAt);

	if (evidence.length === 0) {
		return needsReview(
			"No frame was captured inside the checkpoint window.",
			"Server capture failed or was blocked, and no extension frame covered the checkpoint.",
		);
	}

	const frames = await getMarketFramesWithImages(
		evidence.map((frame) => frame.id),
	);

	const verdict = await judgeCheckpointFrames({
		market: {
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
			observeAt: market.observeAt,
		},
		frames: frames.map((frame) => ({
			id: frame.id,
			capturedAt: frame.capturedAt,
			dataUrl: toDataUrl(frame.mimeType, frame.imageBase64),
		})),
	});

	const validated = validateVisualCheckpointVerdict(
		{
			subjectIdentified: verdict.subjectIdentified,
			absenceProven: verdict.absenceProven,
			outcome: verdict.outcome,
			frameIds: verdict.frameIds,
			reasoning: `${verdict.observedState}. ${verdict.reasoning}`,
			uncertainty: verdict.uncertainty,
		},
		evidence,
		market.observeAt,
	);

	const usesExtensionFrames = evidence.some(
		(frame) => frame.source === "extension",
	);

	return {
		...validated,
		uncertainty: usesExtensionFrames
			? `${validated.uncertainty} Evidence comes from extension-uploaded frames (server capture unavailable); requires manual approval.`
			: validated.uncertainty,
	};
};

/** Approval-time re-validation for checkpoint markets (mirrors validateResolution). */
export const isCheckpointResolutionAutoApprovable = async (
	market: TCheckpointMarket,
	resolution: { outcome: string; evidenceIds: string[] },
) => {
	if (!market.observeAt) return false;

	if (resolution.outcome !== "YES" && resolution.outcome !== "NO") {
		return false;
	}

	if (market.marketType === "viewer_count") {
		if (market.targetViewers === null) return false;

		return (
			resolveViewerOutcome({
				targetViewers: market.targetViewers,
				observedViewers: market.observedViewers,
				observedAt: market.observedViewersAt,
				observeAt: market.observeAt,
			}).outcome === resolution.outcome
		);
	}

	const frames = await getMarketFrameMetadata(market.id, "checkpoint");

	return isVisualEvidenceAutoApprovable(
		resolution.evidenceIds,
		frames,
		market.observeAt,
	);
};
