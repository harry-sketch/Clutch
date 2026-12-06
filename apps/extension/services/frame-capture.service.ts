import type { IVideoFrame, TVideoGapReason } from "@phix/shared";
import {
  captureVideoFrame,
  type TFrameCaptureErrorReason,
} from "@/utils/video-capture";
import {
  getYouTubeVideoId,
  MAX_LIVE_EDGE_LAG_SECONDS,
  type TPlaybackValidationCode,
  validateYouTubePlayback,
} from "@/utils/youtube-playback";

export const FRAME_CAPTURE_INTERVAL = 5_000;

export type TFrameCaptureFailureCode =
  | TPlaybackValidationCode
  | TFrameCaptureErrorReason
  | "tick_skipped";

export interface IFrameCaptureFailure {
  stage: "validation" | "capture" | "scheduler";
  reason: TVideoGapReason;
  code: TFrameCaptureFailureCode;
  message: string;
  failedAt: string;
}

export interface IFrameCaptureContext {
  videoId: string;
  liveEdgeLagSeconds: number;
}

export interface IFrameCaptureStop {
  reason: "manual" | "video_changed";
  videoId: string | null;
  nextVideoId: string | null;
  capturedFrames: number;
  stoppedAt: string;
}

export interface IFrameCaptureOptions {
  intervalMs?: number;
  maxLiveEdgeLagSeconds?: number;
  onFrame: (
    frame: IVideoFrame,
    context: IFrameCaptureContext,
  ) => void | Promise<void>;
  onFailure?: (failure: IFrameCaptureFailure) => void | Promise<void>;
  onStop?: (stop: IFrameCaptureStop) => void;
}

interface ICaptureSession {
  timer: ReturnType<typeof setInterval>;
  videoId: string | null;
  nextIndex: number;
  capturing: boolean;
}

export const createFrameCaptureService = ({
  intervalMs = FRAME_CAPTURE_INTERVAL,
  maxLiveEdgeLagSeconds = MAX_LIVE_EDGE_LAG_SECONDS,
  onFrame,
  onFailure,
  onStop,
}: IFrameCaptureOptions) => {
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    throw new Error("Frame capture interval must be a positive number");
  }

  let session: ICaptureSession | null = null;

  const report = async (failure: Omit<IFrameCaptureFailure, "failedAt">) => {
    try {
      await onFailure?.({ ...failure, failedAt: new Date().toISOString() });
    } catch (error) {
      console.error("Frame capture failure callback failed:", error);
    }
  };

  const end = (reason: IFrameCaptureStop["reason"]) => {
    if (!session) return false;

    const { timer, videoId, nextIndex } = session;

    clearInterval(timer);
    session = null;

    try {
      onStop?.({
        reason,
        videoId,
        nextVideoId: reason === "video_changed" ? getYouTubeVideoId() : null,
        capturedFrames: nextIndex,
        stoppedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Frame capture stop callback failed:", error);
    }

    return true;
  };

  const tick = async (current: ICaptureSession) => {
    if (session !== current) return;

    if (getYouTubeVideoId() !== current.videoId) {
      end("video_changed");

      return;
    }

    if (current.capturing) {
      await report({
        stage: "scheduler",
        reason: "capture_failed",
        code: "tick_skipped",
        message: "Skipped a capture tick: the previous one is still running.",
      });

      return;
    }

    current.capturing = true;

    try {
      const playback = validateYouTubePlayback({ maxLiveEdgeLagSeconds });

      if (!playback.ok) {
        await report({
          stage: "validation",
          reason: playback.reason,
          code: playback.code,
          message: playback.message,
        });

        return;
      }

      const result = captureVideoFrame(playback.video);

      if (!result.ok) {
        await report({
          stage: "capture",
          reason: "capture_failed",
          code: result.reason,
          message: result.message,
        });

        return;
      }

      const { dataUrl, width, height, byteLength, capturedAt } = result.frame;

      await onFrame(
        {
          index: current.nextIndex++,
          dataUrl,
          width,
          height,
          byteLength,
          capturedAt,
        },
        {
          videoId: playback.videoId,
          liveEdgeLagSeconds: playback.liveEdgeLagSeconds,
        },
      );
    } catch (error) {
      console.error("Frame capture callback failed:", error);
    } finally {
      current.capturing = false;
    }
  };

  const start = () => {
    if (session) return false;

    const current: ICaptureSession = {
      timer: setInterval(() => void tick(current), intervalMs),
      videoId: getYouTubeVideoId(),
      nextIndex: 0,
      capturing: false,
    };

    session = current;
    void tick(current);

    return true;
  };

  const stop = () => end("manual");

  const isRunning = () => session !== null;

  return { start, stop, isRunning };
};
