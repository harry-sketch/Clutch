import { handleYouTubeNavigation } from "@/utils/index";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],
  main(ctx) {
    handleYouTubeNavigation(window.location.href);

    ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
      handleYouTubeNavigation(newUrl.href);
    });
  },
});
