// TEMPORARY, development-only helper for visually verifying single-frame and
// scheduled capture. It is only registered when `import.meta.env.DEV` is true (see
// entrypoints/content.ts) and should be removed once capture is wired into a
// real pipeline.

import type { ContentScriptContext } from "#imports";
import { createFrameBatchService } from "@/services/frame-batch.service";
import { captureYouTubeFrame } from "./video-capture";
import type { processVideoBatch } from ".";
import { NEW_VIDEO_BATCH } from "../types";

const PREVIEW_ID = "phix-dev-frame-preview";
const CONTROLS_ID = "phix-dev-frame-capture-controls";
const LOG_PREFIX = "[Phix dev] frame capture:";

const line = (text: string, color = "#e4e4e7") => {
  const element = document.createElement("div");

  element.textContent = text;
  element.style.cssText = `color:${color};margin-top:4px;word-break:break-word;`;

  return element;
};

/**
 * Decodes the captured JPEG itself (not the source video) onto a canvas, so
 * the preview proves the encoded output is a valid image.
 */
const renderJpeg = async (dataUrl: string) => {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  const bitmap = await createImageBitmap(
    new Blob([bytes], { type: "image/jpeg" }),
  );

  const canvas = document.createElement("canvas");

  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.style.cssText = "display:block;width:100%;height:auto;";
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  bitmap.close();

  return canvas;
};

interface IPreview {
  dataUrl?: string;
  lines: string[];
  error?: boolean;
}

const showPreview = async ({ dataUrl, lines, error }: IPreview) => {
  const panel = document.createElement("div");

  panel.id = PREVIEW_ID;
  panel.title = "Click to dismiss";
  panel.style.cssText = [
    "position:fixed",
    "right:16px",
    "bottom:60px",
    "z-index:2147483647",
    "width:340px",
    "padding:10px",
    "border-radius:10px",
    "background:#18181b",
    "border:1px solid #3f3f46",
    "box-shadow:0 8px 24px rgba(0,0,0,.5)",
    "font:12px/1.4 ui-monospace,Menlo,monospace",
    "cursor:pointer",
  ].join(";");
  panel.addEventListener("click", () => panel.remove());

  panel.append(line("Phix dev · frame capture", "#34d399"));

  if (dataUrl) {
    try {
      panel.append(await renderJpeg(dataUrl));
    } catch (decodeError) {
      panel.append(
        line(`Could not decode JPEG: ${String(decodeError)}`, "#f87171"),
      );
    }
  }

  panel.append(
    ...lines.map((text, index) =>
      line(text, error && index === 0 ? "#f87171" : undefined),
    ),
  );

  document.getElementById(PREVIEW_ID)?.remove();
  document.body.append(panel);
};

const createButton = (label: string, background: string) => {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = label;
  button.style.cssText = [
    "padding:8px 12px",
    "border-radius:8px",
    `background:${background}`,
    "color:#fff",
    "border:1px solid rgba(255,255,255,.25)",
    "box-shadow:0 4px 12px rgba(0,0,0,.4)",
    "font:600 12px/1 ui-sans-serif,system-ui,sans-serif",
    "cursor:pointer",
  ].join(";");

  return button;
};

const formatSize = (byteLength: number) =>
  `${(byteLength / 1024).toFixed(1)} KB JPEG`;

const isYouTube = () =>
  window.location.hostname.replace(/^(www|m)\./, "") === "youtube.com";

export const registerDevFrameCaptureTrigger = (ctx: ContentScriptContext) => {
  if (!isYouTube()) return;

  document.getElementById(CONTROLS_ID)?.remove();

  const controls = document.createElement("div");

  controls.id = CONTROLS_ID;
  controls.style.cssText = [
    "position:fixed",
    "right:16px",
    "bottom:16px",
    "z-index:2147483647",
    "display:flex",
    "gap:8px",
  ].join(";");

  const captureButton = createButton("Capture Frame", "#059669");
  const startButton = createButton("Start Capture", "#2563eb");
  const stopButton = createButton("Stop Capture", "#dc2626");

  const syncButtons = () => {
    const running = service.isRunning();

    startButton.disabled = running;
    stopButton.disabled = !running;
    startButton.style.opacity = running ? "0.5" : "1";
    stopButton.style.opacity = running ? "1" : "0.5";
  };

  const service = createFrameBatchService({
    onBatch: async (batch) => {
      console.info(LOG_PREFIX, "batch sending", {
        batchId: batch.batchId,
        identifier: batch.identifier,
        expectedFrames: batch.expectedFrames,
        receivedFrames: batch.frames.length,
      });

      const response = await sendBackgroundRequest<
        Awaited<ReturnType<typeof processVideoBatch>>
      >({
        type: NEW_VIDEO_BATCH,
        payload: batch,
      });

      if (!response.ok) {
        console.error(LOG_PREFIX, "batch ingestion failed", {
          batchId: batch.batchId,
          error: response.error,
        });

        return;
      }

      console.info(LOG_PREFIX, "batch ingestion successful", {
        ...response.data,
      });
    },
    onFrame: (
      { index, dataUrl, width, height, byteLength, capturedAt },
      { videoId, liveEdgeLagSeconds },
    ) => {
      const liveEdgeLag = Number(liveEdgeLagSeconds.toFixed(1));

      console.info(LOG_PREFIX, {
        index,
        width,
        height,
        byteLength,
        capturedAt,
        videoId,
        liveEdgeLag,
      });

      void showPreview({
        dataUrl,
        lines: [
          `frame #${index} · ${width}x${height}`,
          formatSize(byteLength),
          `${liveEdgeLag}s behind live edge`,
          capturedAt,
        ],
      });
    },
    onFailure: ({ stage, reason, code, message, failedAt }) => {
      console.warn(LOG_PREFIX, { stage, reason, code, message, failedAt });

      void showPreview({
        lines: [`${reason} (${stage}: ${code})`, message, failedAt],
        error: true,
      });
    },
    onStop: (stop) => {
      console.info(LOG_PREFIX, "stopped", stop);

      if (stop.reason === "video_changed") {
        void showPreview({
          lines: [
            "capture stopped: video changed",
            `${stop.videoId ?? "none"} -> ${stop.nextVideoId ?? "none"}`,
            stop.stoppedAt,
          ],
          error: true,
        });
      }

      syncButtons();
    },
  });

  captureButton.addEventListener("click", () => {
    const result = captureYouTubeFrame();

    if (!result.ok) {
      console.warn(LOG_PREFIX, result.reason, result.message);

      void showPreview({ lines: [result.reason, result.message], error: true });

      return;
    }

    const { dataUrl, ...details } = result.frame;

    console.info(LOG_PREFIX, details);

    void showPreview({
      dataUrl,
      lines: [
        `${details.width}x${details.height} (source ${details.sourceWidth}x${details.sourceHeight})`,
        formatSize(details.byteLength),
        details.capturedAt,
      ],
    });
  });

  startButton.addEventListener("click", () => {
    if (service.start()) console.info(LOG_PREFIX, "started");

    syncButtons();
  });

  stopButton.addEventListener("click", () => {
    service.stop();
  });

  syncButtons();
  controls.append(captureButton, startButton, stopButton);
  document.body.append(controls);

  ctx.onInvalidated(() => {
    service.stop();
    controls.remove();
    document.getElementById(PREVIEW_ID)?.remove();
  });
};
