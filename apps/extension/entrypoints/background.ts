import type { IChatBuffer } from "@phix/shared";
import {
  CHAT_BATCH_SIZE,
  CHAT_FLUSH_INTERVAL,
  GET_STREAM_CONTEXT,
  GET_STREAM_METADATA,
  NEW_CHAT_MESSAGE,
} from "@/types";
import {
  broadcastStreamContext,
  getStreamContext,
  processChatBatch,
} from "@/utils";

export default defineBackground(() => {
  const map = new Map<number, IChatBuffer>();

  setInterval(() => {
    for (const [_, chatBuffer] of map) {
      if (chatBuffer.message.length === 0) continue;

      const batch = chatBuffer.message.splice(0, chatBuffer.message.length);

      processChatBatch(chatBuffer.stream, batch);
    }
  }, CHAT_FLUSH_INTERVAL);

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

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (!changeInfo.url) return;

    map.delete(tabId);

    if (!tab.active) return;

    const stream = getStreamContext(changeInfo.url);

    await broadcastStreamContext(stream);
  });

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === NEW_CHAT_MESSAGE) {
      if (!sender.tab?.id || !sender.tab.url) return;

      const stream = getStreamContext(sender.tab.url);

      if (!stream) return;

      if (!map.has(sender.tab?.id)) {
        map.set(sender.tab.id, { stream, message: [] });
      }

      const existingChats = map.get(sender.tab.id);

      existingChats?.message.push(message.payload);

      if (existingChats && existingChats?.message.length >= CHAT_BATCH_SIZE) {
        const batch = existingChats?.message.splice(0, CHAT_BATCH_SIZE);

        processChatBatch(existingChats.stream, batch);
      }

      return;
    }

    if (message.type === GET_STREAM_CONTEXT && "payload" in message) {
      sendResponse({ received: true });
      return;
    }

    if (message.type === GET_STREAM_CONTEXT && !("payload" in message)) {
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
            const metadata = await browser.tabs.sendMessage(
              tab.id,
              { type: GET_STREAM_METADATA },
              { frameId: 0 },
            );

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

  browser.tabs.onRemoved.addListener((tabId) => {
    map.delete(tabId);
  });
});
