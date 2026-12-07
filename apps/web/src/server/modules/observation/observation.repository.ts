import type { IVideoGap } from "@phix/shared";
import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { observationWindows } from "../../db/schema";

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

export const createMarketObservations = () => {};
