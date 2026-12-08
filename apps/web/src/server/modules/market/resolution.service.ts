import { TRPCError } from "@trpc/server";
import { env } from "../../../env";
import { validateResolution } from "../../agents/utils";
import { app } from "../../agents/workflow";
import {
	getMarketFrameMetadata,
	getMarketFramesWithImages,
} from "../capture/frame.repository";
import { toDataUrl } from "../capture/frame-capture";
import {
	getMarketObservations,
	hasPendingObservationWindows,
} from "../observation/observation.repository";
import {
	CHECKPOINT_WINDOW_MS,
	checkpointResolutionEligibleAt,
	isCheckpointMarketType,
	type TMarketType,
} from "./checkpoint";
import {
	generateCheckpointResolution,
	isCheckpointResolutionAutoApprovable,
} from "./checkpoint.service";
import {
	getMarketById,
	getMarketByPda,
	getMarketsPendingResolution,
	getMarketsPendingSettlement,
	RESOLUTION_GRACE_PERIOD_MS,
} from "./market.repository";
import {
	approveMarketResolution,
	autoApproveMarketResolution,
	createMarketResolution,
	getMarketResolution,
} from "./resolution.repository";
import { settleMarket } from "./settlement.service";

type TResolutionTiming = {
	marketType: TMarketType;
	createdAt: Date;
	expiresAt: Date;
	observeAt: Date | null;
};

/**
 * When a market may be resolved, and which evidence period must have
 * finished processing first. Legacy markets keep their original rules.
 */
const getResolutionTiming = (market: TResolutionTiming) => {
	if (isCheckpointMarketType(market.marketType) && market.observeAt) {
		return {
			eligibleAt: checkpointResolutionEligibleAt(market.observeAt).getTime(),
			evidenceStart: market.observeAt,
			evidenceEnd: new Date(market.observeAt.getTime() + CHECKPOINT_WINDOW_MS),
		};
	}

	return {
		eligibleAt: market.expiresAt.getTime() + RESOLUTION_GRACE_PERIOD_MS,
		evidenceStart: market.createdAt,
		evidenceEnd: market.expiresAt,
	};
};

export const generateMarketResolution = async (marketId: string) => {
	const existing = await getMarketResolution(marketId);

	if (existing) {
		return existing;
	}

	const market = await getMarketById(marketId);

	if (!market) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Market not found",
		});
	}

	if (market.status === "resolved") {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Market is already resolved",
		});
	}

	const timing = getResolutionTiming(market);

	if (Date.now() < timing.eligibleAt) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Market is not ready for resolution",
		});
	}

	const hasPendingWindows = await hasPendingObservationWindows(
		market.streamId,
		timing.evidenceStart,
		timing.evidenceEnd,
	);

	if (hasPendingWindows) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Video observations are still processing",
		});
	}

	if (isCheckpointMarketType(market.marketType)) {
		return createMarketResolution(
			marketId,
			await generateCheckpointResolution(market),
		);
	}

	const result = await app.invoke({
		mode: "resolution",
		marketId,
	});

	if (!result.resolution) {
		throw new Error("Failed to generate market resolution");
	}

	return createMarketResolution(marketId, result.resolution);
};

export const processExpiredMarkets = async () => {
	const markets = await getMarketsPendingResolution();

	for (const market of markets) {
		try {
			const timing = getResolutionTiming(market);

			// Checkpoint markets become eligible later than the shared query cutoff.
			if (Date.now() < timing.eligibleAt) {
				continue;
			}

			const hasPendingWindows = await hasPendingObservationWindows(
				market.streamId,
				timing.evidenceStart,
				timing.evidenceEnd,
			);

			if (hasPendingWindows) {
				continue;
			}

			const resolution = await generateMarketResolution(market.id);

			console.info("[resolution] Market processed", {
				marketId: market.id,
				outcome: resolution?.outcome,
			});

			if (env.PHIX_AUTO_RESOLUTION_ENABLED !== "true") {
				continue;
			}

			if (resolution?.outcome !== "YES" && resolution?.outcome !== "NO") {
				continue;
			}

			const approval = await autoApproveResolution(market.id);

			if (approval) {
				console.info("[resolution] Market auto-approved", {
					marketId: market.id,
					outcome: approval.approvedOutcome,
					approvedBy: approval.approvedBy,
				});
			}
		} catch (error) {
			console.error("[resolution] Market processing failed", {
				marketId: market.id,
				error,
			});
		}
	}
};

export const processPendingSettlements = async () => {
	if (env.PHIX_AUTO_RESOLUTION_ENABLED !== "true") {
		return;
	}

	const markets = await getMarketsPendingSettlement();

	for (const market of markets) {
		try {
			const result = await settleMarket(market.id);

			console.info("[settlement] Market settled", {
				marketId: market.id,
				outcome: result.outcome,
				signature: result.settlementSignature,
			});
		} catch (error) {
			console.error("[settlement] Market settlement failed", {
				marketId: market.id,
				error,
			});
		}
	}
};

export const approveResolution = async (
	marketId: string,
	outcome: "YES" | "NO" | "INVALID",
	reason: string,
	approvedBy: string,
) => {
	const market = await getMarketById(marketId);

	if (!market) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Market not found",
		});
	}

	if (market.status === "resolved") {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Market is already resolved",
		});
	}

	if (market.expiresAt.getTime() > Date.now()) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Market has not expired yet",
		});
	}

	if (
		isCheckpointMarketType(market.marketType) &&
		market.observeAt &&
		market.observeAt.getTime() > Date.now()
	) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Market checkpoint has not been reached yet",
		});
	}

	const resolution = await getMarketResolution(marketId);

	if (!resolution) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Resolution recommendation not found",
		});
	}

	if (resolution.status !== "pending") {
		throw new TRPCError({
			code: "CONFLICT",
			message: "Resolution is not pending approval",
		});
	}

	if (!reason.trim()) {
		throw new TRPCError({
			code: "BAD_REQUEST",
			message: "Approval reason is required",
		});
	}

	const result = await approveMarketResolution(
		marketId,
		outcome,
		reason,
		approvedBy,
	);

	if (!result) {
		throw new TRPCError({
			code: "CONFLICT",
			message: "Resolution approval failed",
		});
	}

	return result;
};

export const autoApproveResolution = async (marketId: string) => {
	const market = await getMarketById(marketId);

	if (!market || market.status === "resolved") {
		return null;
	}

	const timing = getResolutionTiming(market);

	if (Date.now() < timing.eligibleAt) {
		return null;
	}

	const resolution = await getMarketResolution(marketId);

	if (resolution?.status !== "pending") {
		return null;
	}

	if (resolution.outcome !== "YES" && resolution.outcome !== "NO") {
		return null;
	}

	const hasPendingWindows = await hasPendingObservationWindows(
		market.streamId,
		timing.evidenceStart,
		timing.evidenceEnd,
	);

	if (hasPendingWindows) {
		return null;
	}

	if (isCheckpointMarketType(market.marketType)) {
		const approvable = await isCheckpointResolutionAutoApprovable(
			market,
			resolution,
		);

		if (!approvable) {
			return null;
		}

		return autoApproveMarketResolution(
			marketId,
			resolution.outcome,
			`Automatic approval: ${resolution.reasoning}`,
		);
	}

	const observations = await getMarketObservations(marketId);

	const validatedResolution = validateResolution(
		{
			outcome: resolution.outcome,
			reasoning: resolution.reasoning,
			evidenceIds: resolution.evidenceIds,
			uncertainty: resolution.uncertainty,
		},
		{
			resolutionMarket: market,
			marketObservations: observations,
		},
	);

	if (validatedResolution.outcome !== resolution.outcome) {
		return null;
	}

	return autoApproveMarketResolution(
		marketId,
		resolution.outcome,
		`Automatic approval: ${validatedResolution.reasoning}`,
	);
};

const MAX_DETAIL_FRAMES = 3;

/** Checkpoint timeline, viewer readings and frames for the resolution page. */
const getCheckpointDetails = async (
	market: NonNullable<Awaited<ReturnType<typeof getMarketByPda>>>,
	evidenceIds: Set<string>,
) => {
	if (!isCheckpointMarketType(market.marketType) || !market.observeAt) {
		return null;
	}

	const [baselineFrames, checkpointFrames] = await Promise.all([
		getMarketFrameMetadata(market.id, "baseline"),
		getMarketFrameMetadata(market.id, "checkpoint"),
	]);

	const cited = checkpointFrames.filter((frame) => evidenceIds.has(frame.id));
	const shownCheckpoint = (cited.length > 0 ? cited : checkpointFrames).slice(
		0,
		MAX_DETAIL_FRAMES,
	);

	// Every baseline frame is shown (at most 3 are stored): the frame the
	// question was anchored on may not be the first one.
	const shownIds = [...baselineFrames, ...shownCheckpoint].map(
		(frame) => frame.id,
	);

	const frames = await getMarketFramesWithImages(shownIds);

	return {
		marketType: market.marketType,
		tradingClosesAt: market.expiresAt,
		observeAt: market.observeAt,
		windowEnd: new Date(market.observeAt.getTime() + CHECKPOINT_WINDOW_MS),
		viewers:
			market.marketType === "viewer_count"
				? {
						baseline: market.baselineViewers,
						target: market.targetViewers,
						observed: market.observedViewers,
						observedAt: market.observedViewersAt,
					}
				: null,
		checkpointFrameCount: checkpointFrames.length,
		frames: frames.map((frame) => ({
			id: frame.id,
			kind: frame.kind,
			source: frame.source,
			capturedAt: frame.capturedAt,
			usedAsEvidence: evidenceIds.has(frame.id),
			dataUrl: toDataUrl(frame.mimeType, frame.imageBase64),
		})),
	};
};

/**
 * Public, read-only view of how a market was (or is being) resolved.
 * Never triggers LLM calls, resolution attempts or on-chain transactions.
 */
export const getResolutionDetails = async (marketPda: string) => {
	const market = await getMarketByPda(marketPda);

	if (!market) {
		throw new TRPCError({
			code: "NOT_FOUND",
			message: "Market not found",
		});
	}

	const resolution = await getMarketResolution(market.id);

	const isSettled = market.status === "resolved" && market.outcome !== null;

	const stage = isSettled
		? ("settled" as const)
		: resolution?.status === "approved"
			? ("approved" as const)
			: resolution?.status === "rejected"
				? ("rejected" as const)
				: resolution?.outcome === "NEEDS_REVIEW"
					? ("needs_review" as const)
					: resolution
						? ("recommended" as const)
						: market.expiresAt.getTime() > Date.now()
							? ("active" as const)
							: ("awaiting_resolution" as const);

	const evidenceIds = new Set(resolution?.evidenceIds ?? []);

	// Checkpoint resolutions cite checkpoint frames (shown under `checkpoint`),
	// not observations.
	const observationEvidenceIds = isCheckpointMarketType(market.marketType)
		? new Set<string>()
		: evidenceIds;

	// getMarketObservations is scoped to this market, so a referenced id that
	// belongs to another market (or no longer exists) is reported as unavailable.
	const observations =
		observationEvidenceIds.size > 0
			? (await getMarketObservations(market.id)).filter((observation) =>
					observationEvidenceIds.has(observation.id),
				)
			: [];

	return {
		stage,
		market: {
			marketPda: market.marketPda,
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
			resolutionSource: market.resolutionSource,
			createdAt: market.createdAt,
			expiresAt: market.expiresAt,
			marketType: market.marketType,
			observeAt: market.observeAt,
		},
		checkpoint: await getCheckpointDetails(market, evidenceIds),
		recommendation: resolution
			? {
					outcome: resolution.outcome,
					reasoning: resolution.reasoning,
					uncertainty: resolution.uncertainty,
					createdAt: resolution.createdAt,
				}
			: null,
		approval: resolution
			? {
					status: resolution.status,
					outcome: resolution.approvedOutcome,
					reason: resolution.approvalReason,
					approvedBy: !resolution.approvedBy
						? null
						: resolution.approvedBy === "SYSTEM"
							? ("SYSTEM" as const)
							: ("MANUAL_REVIEWER" as const),
					approvedAt: resolution.approvedAt,
				}
			: null,
		settlement: isSettled
			? {
					outcome: market.outcome,
					signature: market.settlementSignature,
					resolvedAt: market.resolvedAt,
				}
			: null,
		evidence: {
			referencedCount: observationEvidenceIds.size,
			unavailableCount: observationEvidenceIds.size - observations.length,
			// TODO: Add visual evidence (retained frame images from object storage) after the hackathon.
			observations: observations.map((observation) => ({
				id: observation.id,
				status: observation.status,
				supportedOutcome: observation.supportedOutcome,
				eventAt: observation.eventAt,
				windowStart: observation.windowStart,
				windowEnd: observation.windowEnd,
				evidence: observation.evidence,
				reasoning: observation.reasoning,
				uncertainty: observation.uncertainty,
				frameRefs: observation.frameRefs,
			})),
		},
	};
};
