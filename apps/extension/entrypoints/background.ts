import type { IChatBuffer } from "@phix/shared";
import {
  CHAT_BATCH_SIZE,
  CHAT_FLUSH_INTERVAL,
  GENERATE_INSIGHTS,
  GET_STREAM_CONTEXT,
  GET_STREAM_METADATA,
  NEW_CHAT_MESSAGE,
} from "@/types";
import {
  broadcastStreamContext,
  generateInsights,
  getStreamContext,
  getStreamMetadata,
  processChatBatch,
} from "@/utils";

export default defineBackground(() => {
  const map = new Map<number, IChatBuffer>();
  const flushingTabs = new Set<number>();

  const flushChatBuffer = async (tabId: number) => {
    const buffer = map.get(tabId);

    if (!buffer?.message.length) return;

    if (flushingTabs.has(tabId)) return;

    flushingTabs.add(tabId);

    const batch = buffer.message.slice(0, CHAT_BATCH_SIZE);

    try {
      const streamId = await processChatBatch(buffer.stream, batch);

      buffer.streamId = streamId;
      buffer.message.splice(0, batch.length);
    } catch (error) {
      console.error("Batch processing failed:", error);
    } finally {
      flushingTabs.delete(tabId);
    }
  };

  setInterval(() => {
    for (const tabId of map.keys()) {
      void flushChatBuffer(tabId);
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

  const handleGenerateInsights = async () => {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (tab?.id === undefined) return;

    const buffer = map.get(tab.id);

    if (!buffer?.streamId) return;

    return await generateInsights(buffer.streamId);
  };

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === GENERATE_INSIGHTS) {
      handleGenerateInsights()
        .then(sendResponse)
        .catch((err) => sendResponse({ err: err.message }));

      return true;
    }

    if (message.type === NEW_CHAT_MESSAGE) {
      if (!sender.tab?.id || !sender.tab.url) return;

      const stream = getStreamContext(sender.tab.url);

      if (!stream) return;

      if (!map.has(sender.tab?.id)) {
        const buffer: IChatBuffer = {
          stream,
          message: [],
        };

        map.set(sender.tab.id, buffer);

        const tabId = sender.tab.id;

        void getStreamMetadata(tabId).then((metadata) => {
          if (!metadata) return;

          if (map.get(tabId) !== buffer) return;

          if (
            metadata.platform !== buffer.stream.platform ||
            metadata.identifier !== buffer.stream.identifier
          )
            return;

          buffer.stream = metadata;
        });
      }

      const existingChats = map.get(sender.tab.id);

      existingChats?.message.push(message.payload);

      if (existingChats && existingChats?.message.length >= CHAT_BATCH_SIZE) {
        void flushChatBuffer(sender.tab.id);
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
