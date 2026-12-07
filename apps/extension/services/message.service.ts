import type {
  IChatBuffer,
  IStreamContext,
  IVideoObservationBatch,
} from "@phix/shared";
import {
  CHAT_BATCH_SIZE,
  GENERATE_INSIGHTS,
  GET_MARKETS,
  GET_STREAM_CONTEXT,
  GET_STREAM_INSIGHTS,
  NEW_CHAT_MESSAGE,
  NEW_VIDEO_BATCH,
  type TMessageResponse,
  type TStreamKey,
} from "@/types";
import {
  generateInsights,
  getMarketsByStream,
  getStreamContext,
  getStreamInsightsByKey,
  isPhixPage,
  isStreamKey,
  processVideoBatch,
  resolveTabStreamContext,
  toErrorMessage,
} from "@/utils";

interface IMessageService {
  getBuffer: (tabId: number, stream: IStreamContext) => IChatBuffer;
  flushBuffer: (tabId: number, buffer: IChatBuffer) => Promise<void>;
  flushPendingChat: (stream: TStreamKey) => Promise<void>;
}

export const registerMessageListeners = ({
  getBuffer,
  flushBuffer,
  flushPendingChat,
}: IMessageService) => {
  const respond = <T>(
    task: () => Promise<T>,
    sendResponse: (response: TMessageResponse<T>) => void,
  ) => {
    task()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => {
        console.error(error);
        sendResponse({ ok: false, error: toErrorMessage(error) });
      });

    return true;
  };

  const invalidStream = (
    sendResponse: (r: TMessageResponse<never>) => void,
  ) => {
    sendResponse({ ok: false, error: "A valid stream is required" });
  };

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === NEW_VIDEO_BATCH) {
      const batch: IVideoObservationBatch = message.payload;

      return respond(() => processVideoBatch(batch), sendResponse);
    }

    if (message.type === GET_MARKETS) {
      if (!isStreamKey(message.stream)) return invalidStream(sendResponse);

      const stream: TStreamKey = message.stream;

      return respond(
        async () => await getMarketsByStream(stream),
        sendResponse,
      );
    }

    if (message.type === GET_STREAM_INSIGHTS) {
      if (!isStreamKey(message.stream)) {
        return invalidStream(sendResponse);
      }

      const stream: TStreamKey = message.stream;

      return respond(() => getStreamInsightsByKey(stream), sendResponse);
    }

    if (message.type === GENERATE_INSIGHTS) {
      if (!isStreamKey(message.stream)) return invalidStream(sendResponse);

      const stream: TStreamKey = message.stream;

      return respond(async () => {
        await flushPendingChat(stream);

        return await generateInsights(stream);
      }, sendResponse);
    }

    if (message.type === NEW_CHAT_MESSAGE) {
      if (sender.tab?.id === undefined || !sender.tab.url) return;

      const stream = getStreamContext(sender.tab.url);

      if (!stream) return;

      const tabId = sender.tab.id;
      const buffer = getBuffer(tabId, stream);

      buffer.message.push(message.payload);

      if (buffer.message.length >= CHAT_BATCH_SIZE) {
        void flushBuffer(tabId, buffer);
      }

      return;
    }

    if (message.type === GET_STREAM_CONTEXT && "payload" in message) {
      sendResponse({ received: true });
      return;
    }

    if (message.type === GET_STREAM_CONTEXT) {
      return respond(async () => {
        const [tab] = await browser.tabs.query(
          typeof message.windowId === "number"
            ? { active: true, windowId: message.windowId }
            : { active: true, lastFocusedWindow: true },
        );

        if (!tab?.url || tab.id === undefined)
          return {
            stream: null,
            isPhixPage: false,
          };

        const stream = await resolveTabStreamContext(tab.id, tab.url);

        return {
          stream,
          isPhixPage: isPhixPage(tab.url),
        };
      }, sendResponse);
    }
  });
};
