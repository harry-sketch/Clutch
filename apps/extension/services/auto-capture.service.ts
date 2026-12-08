import { hasActiveMarkets, sendVideoBatch } from "@/utils";
import {
  getYouTubeVideoId,
  validateYouTubePlayback,
} from "@/utils/youtube-playback";
import { createFrameBatchService } from "./frame-batch.service";

const MARKET_CHECK_INTERVAL = 15_000;

export const createAutoCaptureService = () => {
  let activeVideoId: string | null = null;
  let isChecking = false;
  let disposed = false;

  const capture = createFrameBatchService({
    onBatch: async (batch) => {
      try {
        await sendVideoBatch(batch);
      } catch (error) {
        console.error("[Phix] Batch transmission failed");
      }
    },
  });

  const stop = () => {
    capture.stop();
    activeVideoId = null;
  };

  const sync = async () => {
    if (disposed) return;

    const videoId = getYouTubeVideoId();

    if (activeVideoId && activeVideoId !== videoId) {
      stop();
    }

    if (!videoId || isChecking) return;

    isChecking = true;

    try {
      // Capture while the stream is live even before any market exists: the
      // backend needs current frames to generate a visual market, and its own
      // capture is often blocked. With a market open, keep capturing through
      // its checkpoint even if playback briefly stops validating as live.
      const hasMarkets =
        validateYouTubePlayback().ok ||
        (await hasActiveMarkets({
          platform: "youtube",
          identifier: videoId,
        }));

      if (disposed || getYouTubeVideoId() !== videoId) {
        return;
      }

      if (hasMarkets && !capture.isRunning()) {
        if (capture.start()) {
          activeVideoId = videoId;
          console.info("[Phix] Automatic capture started");
        }
      }

      if (!hasMarkets && capture.isRunning()) {
        stop();
        console.info("[Phix] Automatic capture stopped");
      }
    } catch (error) {
      stop();
      console.error("[Phix] Market check failed", error);
    } finally {
      isChecking = false;
    }
  };

  const timer = setInterval(() => {
    void sync();
  }, MARKET_CHECK_INTERVAL);

  void sync();

  const dispose = () => {
    disposed = true;
    clearInterval(timer);
    stop();
  };

  return { sync, dispose };
};
