import type {
  IVideoFrame,
  IVideoGap,
  IVideoObservationBatch,
  TPlatform,
  TVideoGapReason,
} from "@phix/shared";

export const FRAME_BATCH_WINDOW = 30_000;
export const MAX_BATCH_BYTES = 2 * 1024 * 1024;

const MISSED_TICK_REASON: TVideoGapReason = "capture_failed";

export interface IFrameBatcherOptions {
  sessionId: string;
  platform: TPlatform;
  identifier: string;
  startedAt: number;
  intervalMs: number;
  windowMs?: number;
  maxBatchBytes?: number;
  createBatchId?: () => string;
  onBatch: (batch: IVideoObservationBatch) => void | Promise<void>;
}

type TSlot = { frame: IVideoFrame } | { reason: TVideoGapReason };

interface IBatchWindow {
  index: number;
  slots: (TSlot | undefined)[];
  byteLength: number;
}

const toIso = (time: number) => new Date(time).toISOString();

export const createFrameBatcher = ({
  sessionId,
  platform,
  identifier,
  startedAt,
  intervalMs,
  windowMs = FRAME_BATCH_WINDOW,
  maxBatchBytes = MAX_BATCH_BYTES,
  createBatchId = () => crypto.randomUUID(),
  onBatch,
}: IFrameBatcherOptions) => {
  if (!(intervalMs > 0) || !(windowMs > 0) || windowMs % intervalMs !== 0) {
    throw new Error("Batch window must be a positive multiple of the interval");
  }

  const slotsPerWindow = windowMs / intervalMs;
  // Grace for timer jitter: a tick may land slightly before or after its slot.
  const tolerance = intervalMs / 10;

  const createWindow = (index: number): IBatchWindow => ({
    index,
    slots: new Array<TSlot | undefined>(slotsPerWindow).fill(undefined),
    byteLength: 0,
  });

  let current = createWindow(0);
  let lastSlot = 0;
  let closed = false;

  const windowStartOf = (index: number) => startedAt + index * windowMs;

  const emit = (batch: IVideoObservationBatch) => {
    try {
      Promise.resolve(onBatch(batch)).catch((error) => {
        console.error("Frame batch callback failed:", error);
      });
    } catch (error) {
      console.error("Frame batch callback failed:", error);
    }
  };

  const createBatch = (
    windowStart: number,
    windowEnd: number,
    expectedFrames: number,
    frames: IVideoFrame[],
    gaps: IVideoGap[],
  ): IVideoObservationBatch => ({
    batchId: createBatchId(),
    sessionId,
    platform,
    identifier,
    windowStart: toIso(windowStart),
    windowEnd: toIso(windowEnd),
    expectedFrames,
    frames,
    gaps,
  });

  const closeWindow = (
    window: IBatchWindow,
    windowEnd: number,
    expectedFrames: number,
  ) => {
    const windowStart = windowStartOf(window.index);
    const frames: IVideoFrame[] = [];
    const gaps: IVideoGap[] = [];

    let open: { reason: TVideoGapReason; start: number; end: number } | null =
      null;

    const closeGap = () => {
      if (!open) return;

      gaps.push({
        startedAt: toIso(open.start),
        endedAt: toIso(open.end),
        reason: open.reason,
      });
      open = null;
    };

    for (let slot = 0; slot < expectedFrames; slot++) {
      const entry = window.slots[slot];

      if (entry && "frame" in entry) {
        closeGap();
        frames.push(entry.frame);

        continue;
      }

      const reason = entry?.reason ?? MISSED_TICK_REASON;
      const start = windowStart + slot * intervalMs;
      const end = Math.min(start + intervalMs, windowEnd);

      if (open && open.reason === reason) {
        open.end = end;
      } else {
        closeGap();
        open = { reason, start, end };
      }
    }

    closeGap();

    emit(createBatch(windowStart, windowEnd, expectedFrames, frames, gaps));
  };

  // Closes every window before `index`. Windows that received no ticks at all
  // (throttled or suspended tab) are reported as one zero-frame batch.
  const advanceTo = (index: number) => {
    if (index <= current.index) return;

    closeWindow(current, windowStartOf(current.index + 1), slotsPerWindow);

    const idleWindows = index - current.index - 1;

    if (idleWindows > 0) {
      const idleStart = windowStartOf(current.index + 1);
      const idleEnd = windowStartOf(index);

      emit(
        createBatch(idleStart, idleEnd, idleWindows * slotsPerWindow, [], [
          {
            startedAt: toIso(idleStart),
            endedAt: toIso(idleEnd),
            reason: MISSED_TICK_REASON,
          },
        ]),
      );
    }

    current = createWindow(index);
  };

  const record = (at: number, entry: TSlot) => {
    if (closed) return;

    const elapsed = Math.max(0, at - startedAt);
    const globalSlot = Math.max(
      lastSlot,
      Math.floor((elapsed + tolerance) / intervalMs),
    );

    lastSlot = globalSlot;
    advanceTo(Math.floor(globalSlot / slotsPerWindow));

    const slot = globalSlot % slotsPerWindow;
    const existing = current.slots[slot];

    if (existing && ("frame" in existing || !("frame" in entry))) return;

    if (!("frame" in entry)) {
      current.slots[slot] = entry;

      return;
    }

    if (current.byteLength + entry.frame.byteLength > maxBatchBytes) {
      current.slots[slot] = { reason: "payload_limit" };

      return;
    }

    current.slots[slot] = entry;
    current.byteLength += entry.frame.byteLength;
  };

  const addFrame = (frame: IVideoFrame) => {
    const capturedAt = Date.parse(frame.capturedAt);

    record(Number.isFinite(capturedAt) ? capturedAt : Date.now(), { frame });
  };

  const addGap = (reason: TVideoGapReason, at: number) => {
    record(at, { reason });
  };

  const flush = (endedAt: number) => {
    if (closed) return;

    closed = true;

    advanceTo(Math.floor(Math.max(0, endedAt - startedAt) / windowMs));

    const windowStart = windowStartOf(current.index);
    const windowEnd = Math.min(
      Math.max(endedAt, windowStart),
      windowStart + windowMs,
    );
    const lastOccupied = current.slots.findLastIndex(Boolean);
    const elapsedSlots =
      Math.floor((windowEnd - windowStart - tolerance) / intervalMs) + 1;
    const expectedFrames = Math.min(
      slotsPerWindow,
      Math.max(elapsedSlots, lastOccupied + 1, 0),
    );

    if (expectedFrames > 0) closeWindow(current, windowEnd, expectedFrames);

    current = createWindow(current.index);
  };

  return { sessionId, identifier, addFrame, addGap, flush };
};
