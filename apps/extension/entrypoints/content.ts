import { GET_STREAM_METADATA } from "@/types";
import {
  getYouTubeStreamMetadata,
  handleYouTubeNavigation,
} from "@/utils/index";
import { registerDevFrameCaptureTrigger } from "@/utils/video-capture.dev";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],

  main(ctx) {
    // Temporary: manual single-frame capture check, dev builds only.
    if (import.meta.env.DEV) registerDevFrameCaptureTrigger(ctx);

    browser.runtime.onMessage.addListener((message, _, sendResponse) => {
      if (message.type === GET_STREAM_METADATA) {
        const stream = getYouTubeStreamMetadata(window.location.href);

        sendResponse(stream);
      }
    });

    ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
      handleYouTubeNavigation(newUrl.href);
    });

    handleYouTubeNavigation(window.location.href);
  },
});
