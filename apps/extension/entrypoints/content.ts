import { GET_STREAM_METADATA } from "@/types";
import { createAutoCaptureService } from "@/services/auto-capture.service";
import {
  getYouTubeStreamMetadata,
  handleYouTubeNavigation,
} from "@/utils/index";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],

  main(ctx) {
    const isYouTube =
      window.location.hostname === "youtube.com" ||
      window.location.hostname.endsWith(".youtube.com");

    const autoCapture =
      isYouTube && import.meta.env.DEV ? createAutoCaptureService() : null;

    browser.runtime.onMessage.addListener((message, _, sendResponse) => {
      if (message.type === GET_STREAM_METADATA) {
        const stream = getYouTubeStreamMetadata(window.location.href);

        sendResponse(stream);
      }
    });

    ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
      handleYouTubeNavigation(newUrl.href);

      void autoCapture?.sync();
    });

    handleYouTubeNavigation(window.location.href);

    ctx.onInvalidated(() => {
      autoCapture?.dispose();
    });
  },
});
