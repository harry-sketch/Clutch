export const FRAME_MAX_WIDTH = 640;
export const FRAME_JPEG_QUALITY = 0.7;
export const FRAME_MIME_TYPE = "image/jpeg";

export interface ICapturedFrame {
  dataUrl: string;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  byteLength: number;
  capturedAt: string;
}

export type TFrameCaptureErrorReason =
  | "unsupported_page"
  | "video_not_found"
  | "video_not_ready"
  | "protected_content"
  | "canvas_unavailable"
  | "canvas_tainted"
  | "capture_failed";

export type TFrameCaptureResult =
  | { ok: true; frame: ICapturedFrame }
  | { ok: false; reason: TFrameCaptureErrorReason; message: string };

const fail = (
  reason: TFrameCaptureErrorReason,
  message: string,
): TFrameCaptureResult => ({ ok: false, reason, message });

export const isYouTubeWatchPage = (): boolean => {
  const hostname = window.location.hostname.replace(/^(www|m)\./, "");

  return hostname === "youtube.com" && window.location.pathname === "/watch";
};

const hasVideoDimensions = (video: HTMLVideoElement) =>
  video.videoWidth > 0 && video.videoHeight > 0;

export const findYouTubeVideoElement = (): HTMLVideoElement | null => {
  if (!isYouTubeWatchPage()) return null;

  const main = document.querySelector<HTMLVideoElement>(
    "#movie_player video.html5-main-video, #movie_player video",
  );

  if (main) return main;

  let best: HTMLVideoElement | null = null;
  let bestArea = 0;

  for (const video of document.querySelectorAll("video")) {
    const { width, height } = video.getBoundingClientRect();
    const area = width * height;

    if (area > bestArea) {
      best = video;
      bestArea = area;
    }
  }

  return best;
};

export const isVideoReadyForCapture = (video: HTMLVideoElement): boolean =>
  video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
  hasVideoDimensions(video);

export const getFrameDimensions = (
  sourceWidth: number,
  sourceHeight: number,
  maxWidth = FRAME_MAX_WIDTH,
) => {
  const scale = Math.min(1, maxWidth / sourceWidth);

  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
};

const getDataUrlByteLength = (dataUrl: string) => {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;

  return Math.floor((base64.length * 3) / 4) - padding;
};

export const captureVideoFrame = (
  video: HTMLVideoElement,
): TFrameCaptureResult => {
  if (!isVideoReadyForCapture(video)) {
    return fail(
      "video_not_ready",
      `Video has no frame to capture yet (readyState ${video.readyState}, ${video.videoWidth}x${video.videoHeight}).`,
    );
  }

  if (video.mediaKeys) {
    return fail(
      "protected_content",
      "Video is using protected (DRM) playback and cannot be captured.",
    );
  }

  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const { width, height } = getFrameDimensions(sourceWidth, sourceHeight);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) {
    return fail("canvas_unavailable", "Could not create a 2D canvas context.");
  }

  try {
    context.drawImage(video, 0, 0, width, height);

    const capturedAt = new Date().toISOString();
    const dataUrl = canvas.toDataURL(FRAME_MIME_TYPE, FRAME_JPEG_QUALITY);

    if (!dataUrl.startsWith(`data:${FRAME_MIME_TYPE};base64,`)) {
      return fail("capture_failed", "Canvas did not produce a JPEG image.");
    }

    return {
      ok: true,
      frame: {
        dataUrl,
        width,
        height,
        sourceWidth,
        sourceHeight,
        byteLength: getDataUrlByteLength(dataUrl),
        capturedAt,
      },
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "SecurityError") {
      return fail(
        "canvas_tainted",
        "The browser blocked reading this video's pixels (cross-origin or protected source).",
      );
    }

    return fail(
      "capture_failed",
      error instanceof Error ? error.message : String(error),
    );
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
};

export const captureYouTubeFrame = (): TFrameCaptureResult => {
  if (!isYouTubeWatchPage()) {
    return fail(
      "unsupported_page",
      "Frame capture is only supported on YouTube watch pages.",
    );
  }

  const video = findYouTubeVideoElement();

  if (!video) {
    return fail("video_not_found", "No video element found on this page.");
  }

  return captureVideoFrame(video);
};
