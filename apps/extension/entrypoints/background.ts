import { GET_STREAM_CONTEXT } from "@/types";
import { getStreamContext } from "@/utils";

export default defineBackground(() => {
  browser.sidePanel
    .setPanelBehavior({
      openPanelOnActionClick: true,
    })
    .catch(console.error);

  browser.tabs.onActivated.addListener(async (activeInfo) => {
    const [tab] = await browser.tabs.query({
      active: true,
      windowId: activeInfo.windowId,
    });

    const stream = tab?.url ? getStreamContext(tab.url) : null;

    await broadcastStreamContext(stream);
  });

  browser.tabs.onUpdated.addListener(async (_, changeInfo, tab) => {
    if (!changeInfo.url || !tab.active) return null;

    const stream = getStreamContext(changeInfo.url);

    await broadcastStreamContext(stream);
  });

  browser.runtime.onMessage.addListener((message, _, sendResponse) => {
    if (message.type === GET_STREAM_CONTEXT) {
      browser.tabs
        .query({
          active: true,
          lastFocusedWindow: true,
        })
        .then(([tab]) => {
          if (!tab?.url) return sendResponse(null);

          const stream = getStreamContext(tab.url);

          sendResponse(stream);
        })
        .catch((err) => {
          console.log(err);
          sendResponse(null);
        });

      return true;
    }
  });
});
