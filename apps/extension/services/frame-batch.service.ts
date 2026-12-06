import type { IVideoObservationBatch } from "@phix/shared";
import {
  createFrameBatcher,
  FRAME_BATCH_WINDOW,
  MAX_BATCH_BYTES,
} from "@/utils/frame-batcher";
import { getYouTubeVideoId } from "@/utils/youtube-playback";
import {
  createFrameCaptureService,
  FRAME_CAPTURE_INTERVAL,
  type IFrameCaptureOptions,
} from "./frame-capture.service";

export interface IFrameBatchOptions extends Partial<IFrameCaptureOptions> {
  windowMs?: number;
  maxBatchBytes?: number;
  onBatch: (batch: IVideoObservationBatch) => void | Promise<void>;
}

export const createFrameBatchService = ({
  intervalMs = FRAME_CAPTURE_INTERVAL,
  windowMs = FRAME_BATCH_WINDOW,
  maxBatchBytes = MAX_BATCH_BYTES,
  maxLiveEdgeLagSeconds,
  onBatch,
  onFrame,
  onFailure,
  onStop,
}: IFrameBatchOptions) => {
  let batcher: ReturnType<typeof createFrameBatcher> | null = null;

  const capture = createFrameCaptureService({
    intervalMs,
    maxLiveEdgeLagSeconds,
    onFrame: (frame, context) => {
      if (batcher && context.videoId === batcher.identifier) {
        batcher.addFrame(frame);
      }

      return onFrame?.(frame, context);
    },
    onFailure: (failure) => {
      batcher?.addGap(failure.reason, Date.parse(failure.failedAt));

      return onFailure?.(failure);
    },
    onStop: (stop) => {
      batcher?.flush(Date.parse(stop.stoppedAt));
      batcher = null;

      onStop?.(stop);
    },
  });

  const start = () => {
    if (capture.isRunning()) return false;

    const identifier = getYouTubeVideoId();

    if (!identifier) {
      void onFailure?.({
        stage: "validation",
        reason: "not_live",
        code: "unsupported_page",
        message: "Capture can only start on a YouTube watch page.",
        failedAt: new Date().toISOString(),
      });

      return false;
    }

    batcher = createFrameBatcher({
      sessionId: crypto.randomUUID(),
      platform: "youtube",
      identifier,
      startedAt: Date.now(),
      intervalMs,
      windowMs,
      maxBatchBytes,
      onBatch,
    });

    return capture.start();
  };

  const stop = () => capture.stop();

  const isRunning = () => capture.isRunning();

  return { start, stop, isRunning };
};
