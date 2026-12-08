import { TRPCError } from "@trpc/server";
import { env } from "../../../env";
import { validateResolution } from "../../agents/utils";
import { app } from "../../agents/workflow";
import {
	getMarketObservations,
	hasPendingObservationWindows,
} from "../observation/observation.repository";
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

	const eligibleAt = market.expiresAt.getTime() + RESOLUTION_GRACE_PERIOD_MS;

	if (Date.now() < eligibleAt) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Market is not ready for resolution",
		});
	}

	const hasPendingWindows = await hasPendingObservationWindows(
		market.streamId,
		market.createdAt,
		market.expiresAt,
	);

	if (hasPendingWindows) {
		throw new TRPCError({
			code: "PRECONDITION_FAILED",
			message: "Video observations are still processing",
		});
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
			const hasPendingWindows = await hasPendingObservationWindows(
				market.streamId,
				market.createdAt,
				market.expiresAt,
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

	const eligibleAt = market.expiresAt.getTime() + RESOLUTION_GRACE_PERIOD_MS;

	if (Date.now() < eligibleAt) {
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
		market.createdAt,
		market.expiresAt,
	);

	if (hasPendingWindows) {
		return null;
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

	// getMarketObservations is scoped to this market, so a referenced id that
	// belongs to another market (or no longer exists) is reported as unavailable.
	const observations =
		evidenceIds.size > 0
			? (await getMarketObservations(market.id)).filter((observation) =>
					evidenceIds.has(observation.id),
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
		},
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
			referencedCount: evidenceIds.size,
			unavailableCount: evidenceIds.size - observations.length,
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
