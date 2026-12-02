import { GET_STREAM_METADATA } from "@/types";
import {
  getYouTubeStreamMetadata,
  handleYouTubeNavigation,
} from "@/utils/index";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],
  main(ctx) {
    handleYouTubeNavigation(window.location.href);

    ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
      handleYouTubeNavigation(newUrl.href);
    });

    browser.runtime.onMessage.addListener((message, _, sendResponse) => {
      if (message.type === GET_STREAM_METADATA) {
        const stream = getYouTubeStreamMetadata(window.location.href);
        sendResponse(stream);
      }
    });
  },
});
