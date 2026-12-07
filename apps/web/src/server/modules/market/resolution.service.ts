import { TRPCError } from "@trpc/server";
import { app } from "../../agents/workflow";
import { hasPendingObservationWindows } from "../observation/observation.repository";
import {
  getMarketById,
  getMarketsPendingResolution,
  RESOLUTION_GRACE_PERIOD_MS,
} from "./market.repository";
import {
  approveMarketResolution,
  createMarketResolution,
  getMarketResolution,
} from "./resolution.repository";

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
    } catch (error) {
      console.error("[resolution] Market processing failed", {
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
