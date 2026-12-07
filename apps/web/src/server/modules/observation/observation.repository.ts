import type { IVideoGap } from "@phix/shared";
import { and, asc, eq, gt, lt } from "drizzle-orm";
import type { TObservation } from "../../agents/schemas";
import { db } from "../../db";
import { marketObservations, observationWindows } from "../../db/schema";

type TTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type TInsertObservationWindow = {
  streamId: string;
  batchId: string;
  sessionId: string;
  windowStart: Date;
  windowEnd: Date;
  expectedFrames: number;
  usableFrames: number;
  gaps: IVideoGap[];
};

export const findObservationWindow = async (
  streamId: string,
  batchId: string,
) => {
  const result = await db
    .select()
    .from(observationWindows)
    .where(
      and(
        eq(observationWindows.streamId, streamId),
        eq(observationWindows.batchId, batchId),
      ),
    )
    .limit(1);

  return result[0] ?? null;
};

export const insertObservationWindow = async (
  window: TInsertObservationWindow,
) => {
  const result = await db
    .insert(observationWindows)
    .values({
      streamId: window.streamId,
      batchId: window.batchId,
      sessionId: window.sessionId,
      windowStart: window.windowStart,
      windowEnd: window.windowEnd,
      expectedFrames: window.expectedFrames,
      usableFrames: window.usableFrames,
      gaps: window.gaps,
      status: "processing",
    })
    .onConflictDoNothing({
      target: [observationWindows.streamId, observationWindows.batchId],
    })
    .returning();

  return result[0] ?? null;
};

export const createMarketObservations = async (
  windowId: string,
  observations: TObservation[],
  tx?: TTransaction,
) => {
  if (observations.length === 0) {
    return [];
  }

  const values = observations.map((observation) => ({
    windowId,
    frameRefs: observation.frameRefs,
    evidence: observation.evidence,
    reasoning: observation.reasoning,
    uncertainty: observation.uncertainty,
    marketId: observation.marketId,
    status: observation.status,
    eventAt: observation.eventAt ? new Date(observation.eventAt) : null,
  }));

  const results = await (tx ?? db)
    .insert(marketObservations)
    .values(values)
    .onConflictDoNothing({
      target: [marketObservations.windowId, marketObservations.marketId],
    })
    .returning();

  return results;
};

export const updateObservationWindowStatus = async (
  windowId: string,
  status: "processing" | "analyzed" | "failed",
  model: string | null = null,
  error: string | null = null,
) => {
  const [result] = await db
    .update(observationWindows)
    .set({ status, model, error, updatedAt: new Date() })
    .where(
      and(
        eq(observationWindows.id, windowId),
        eq(observationWindows.status, "processing"),
      ),
    )
    .returning();

  return result ?? null;
};

export const completeObservationWindow = async (
  windowId: string,
  observations: TObservation[],
  model: string | null,
) => {
  return db.transaction(async (tx) => {
    const [window] = await tx
      .update(observationWindows)
      .set({
        status: "analyzed",
        model,
        error: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(observationWindows.id, windowId),
          eq(observationWindows.status, "processing"),
        ),
      )
      .returning();

    if (!window) {
      throw new Error("Observation window is not processing");
    }

    const insertedObservations = await createMarketObservations(
      windowId,
      observations,
      tx,
    );

    if (insertedObservations.length !== observations.length) {
      throw new Error("Incomplete observation persistence");
    }

    return {
      window,
      observations: insertedObservations,
    };
  });
};

export const getMarketObservations = (marketId: string) => {
  return db
    .select({
      id: marketObservations.id,
      marketId: marketObservations.marketId,
      windowId: marketObservations.windowId,
      status: marketObservations.status,
      eventAt: marketObservations.eventAt,
      frameRefs: marketObservations.frameRefs,
      evidence: marketObservations.evidence,
      reasoning: marketObservations.reasoning,
      uncertainty: marketObservations.uncertainty,

      windowStart: observationWindows.windowStart,
      windowEnd: observationWindows.windowEnd,
      expectedFrames: observationWindows.expectedFrames,
      usableFrames: observationWindows.usableFrames,
      gaps: observationWindows.gaps,
    })
    .from(marketObservations)
    .innerJoin(
      observationWindows,
      eq(marketObservations.windowId, observationWindows.id),
    )
    .where(
      and(
        eq(marketObservations.marketId, marketId),
        eq(observationWindows.status, "analyzed"),
      ),
    )
    .orderBy(asc(observationWindows.windowStart));
};

export const hasPendingObservationWindows = async (
  streamId: string,
  createdAt: Date,
  expiresAt: Date,
): Promise<boolean> => {
  const [result] = await db
    .select({ id: observationWindows.id })
    .from(observationWindows)
    .where(
      and(
        eq(observationWindows.streamId, streamId),
        eq(observationWindows.status, "processing"),
        lt(observationWindows.windowStart, expiresAt),
        gt(observationWindows.windowEnd, createdAt),
      ),
    )
    .limit(1);

  return Boolean(result);
};
