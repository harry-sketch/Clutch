import { GET_STREAM_CONTEXT, GET_STREAM_METADATA } from "@/types";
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
        .then(async ([tab]) => {
          if (!tab?.url || tab.id === undefined) {
            return sendResponse(null);
          }

          const stream = getStreamContext(tab.url);

          if (stream?.platform !== "youtube") {
            return sendResponse(stream);
          }

          try {
            const metadata = await browser.tabs.sendMessage(tab.id, {
              type: GET_STREAM_METADATA,
            });

            sendResponse(metadata ?? stream);
          } catch (error) {
            console.error(error);
            sendResponse(stream);
          }
        })
        .catch((error) => {
          console.error(error);
          sendResponse(null);
        });

      return true;
    }
  });
});
