import { GET_STREAM_METADATA } from "@/types";
import {
  getYouTubeStreamMetadata,
  handleYouTubeNavigation,
} from "@/utils/index";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],

  main(ctx) {
    console.log("PHIX: Main content script connected", window.location.href);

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
