import { extractYouTubeVideoTitle, getStreamContext } from "@/utils/index";

export default defineContentScript({
  matches: ["*://*.youtube.com/*", "*://*.twitch.tv/*", "*://*.kick.com/*"],
  main() {
    const stream = getStreamContext(window.location.href);

    if (stream?.platform !== "youtube") return;

    const title = extractYouTubeVideoTitle();

    if (title) {
      console.log({ title });
      return;
    }

    const observer = new MutationObserver(() => {
      const title = extractYouTubeVideoTitle();

      if (title) {
        console.log({ title });
        observer.disconnect();
        clearTimeout(timeoutId);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    const timeoutId = setTimeout(() => {
      observer.disconnect();
    }, 10000);
  },
});
