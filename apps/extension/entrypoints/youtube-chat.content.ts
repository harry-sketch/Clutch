import { observeYouTubeChatMessages } from "@/utils";

export default defineContentScript({
  matches: ["*://*.youtube.com/live_chat*"],
  allFrames: true,
  runAt: "document_idle",

  main(ctx) {
    const cleanup = observeYouTubeChatMessages();

    ctx.onInvalidated(() => {
      cleanup?.();
    });
  },
});
