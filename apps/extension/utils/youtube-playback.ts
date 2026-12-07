import type { TVideoGapReason } from "@phix/shared";
import { extractYouTubeVideoId } from "@/utils/index";
import {
  findYouTubeVideoElement,
  isVideoReadyForCapture,
  isYouTubeWatchPage,
} from "./video-capture";

export const MAX_LIVE_EDGE_LAG_SECONDS = 15;

export type TPlaybackValidationCode =
  | "unsupported_page"
  | "video_not_found"
  | "player_not_found"
  | "ad_playing"
  | "live_status_unknown"
  | "not_live"
  | "paused"
  | "ended"
  | "seeking"
  | "insufficient_data"
  | "live_edge_unknown"
  | "behind_live_edge";

export type TPlaybackValidationReason = Extract<
  TVideoGapReason,
  "ad" | "paused" | "behind_live_edge" | "not_live" | "not_ready"
>;

export interface IPlaybackValidationOptions {
  maxLiveEdgeLagSeconds?: number;
}

export type TPlaybackValidationResult =
  | {
      ok: true;
      video: HTMLVideoElement;
      videoId: string;
      liveEdgeLagSeconds: number;
    }
  | {
      ok: false;
      reason: TPlaybackValidationReason;
      code: TPlaybackValidationCode;
      message: string;
    };

const fail = (
  reason: TPlaybackValidationReason,
  code: TPlaybackValidationCode,
  message: string,
): TPlaybackValidationResult => ({
  ok: false,
  reason,
  code,
  message,
});

export const getYouTubeVideoId = (): string | null =>
  isYouTubeWatchPage() ? extractYouTubeVideoId(window.location.href) : null;

const AD_CLASSES = ["ad-showing", "ad-interrupting"];

const getLiveEdgeLagSeconds = (video: HTMLVideoElement): number | null => {
  const { seekable } = video;

  if (seekable.length === 0) return null;

  const liveEdge = seekable.end(seekable.length - 1);
  const lag = liveEdge - video.currentTime;

  return Number.isFinite(lag) ? Math.max(0, lag) : null;
};

export const validateYouTubePlayback = ({
  maxLiveEdgeLagSeconds = MAX_LIVE_EDGE_LAG_SECONDS,
}: IPlaybackValidationOptions = {}): TPlaybackValidationResult => {
  const videoId = getYouTubeVideoId();

  if (!videoId) {
    return fail(
      "not_live",
      "unsupported_page",
      "Not a YouTube watch page with a video identifier.",
    );
  }

  const video = findYouTubeVideoElement();

  if (!video) {
    return fail("not_ready", "video_not_found", "No video element found.");
  }

  const player = video.closest(".html5-video-player");

  if (!player) {
    return fail(
      "not_ready",
      "player_not_found",
      "YouTube player container not found, so ad status cannot be determined.",
    );
  }

  if (AD_CLASSES.some((name) => player.classList.contains(name))) {
    return fail("ad", "ad_playing", "An advertisement is playing.");
  }

  const timeDisplay = player.querySelector(".ytp-time-display");

  if (!timeDisplay) {
    return fail(
      "not_ready",
      "live_status_unknown",
      "YouTube time display not found, so live status cannot be determined.",
    );
  }

  if (!timeDisplay.classList.contains("ytp-live")) {
    return fail("not_live", "not_live", "The video is not a livestream.");
  }

  if (video.ended) {
    return fail("not_live", "ended", "Playback has ended.");
  }

  if (video.paused) {
    return fail("paused", "paused", "Playback is paused.");
  }

  if (video.seeking) {
    return fail("not_ready", "seeking", "Playback is seeking.");
  }

  if (
    video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA ||
    !isVideoReadyForCapture(video)
  ) {
    return fail(
      "not_ready",
      "insufficient_data",
      `Playback is buffering (readyState ${video.readyState}, ${video.videoWidth}x${video.videoHeight}).`,
    );
  }

  const liveEdgeLagSeconds = getLiveEdgeLagSeconds(video);

  if (liveEdgeLagSeconds === null) {
    return fail(
      "not_ready",
      "live_edge_unknown",
      "The video reports no seekable range, so the live edge cannot be determined.",
    );
  }

  // Prioritize YouTube's own live-edge indicator.
  const liveBadge = player.querySelector(".ytp-live-badge");

  const isBehindLiveEdge = liveBadge
    ? !liveBadge.classList.contains("ytp-live-badge-is-livehead")
    : liveEdgeLagSeconds > maxLiveEdgeLagSeconds;

  if (isBehindLiveEdge) {
    return fail(
      "behind_live_edge",
      "behind_live_edge",
      "Playback is not at the live edge.",
    );
  }

  return {
    ok: true,
    video,
    videoId,
    liveEdgeLagSeconds,
  };
};
