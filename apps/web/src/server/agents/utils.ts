import type { IVideoFrame } from "@phix/shared";
import type { TObservation } from "./schemas";
import type { TPhixState } from "./state";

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
