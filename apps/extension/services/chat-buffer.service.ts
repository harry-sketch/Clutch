import type { IChatBuffer, IStreamContext } from "@phix/shared";
import { CHAT_BATCH_SIZE, type TStreamKey } from "@/types";
import { getStreamMetadata, isSameStream, processChatBatch } from "@/utils";

export const createChatBufferService = () => {
  const chatBuffers = new Map<number, IChatBuffer>();

  const flushing = new WeakMap<IChatBuffer, Promise<void>>();

  const refreshMetadata = async (tabId: number, buffer: IChatBuffer) => {
    if (buffer.stream.platform !== "youtube") return;
    if (buffer.stream.title && buffer.stream.channelName) return;

    const metadata = await getStreamMetadata(tabId);

    if (!metadata || !isSameStream(metadata, buffer.stream)) return;

    buffer.stream = {
      ...buffer.stream,
      ...metadata,
      title: metadata.title ?? buffer.stream.title,
      channelName: metadata.channelName ?? buffer.stream.channelName,
    };
  };

  const flushBuffer = (tabId: number, buffer: IChatBuffer): Promise<void> => {
    const pending = flushing.get(buffer);

    if (pending) return pending;

    if (buffer.message.length === 0) return Promise.resolve();

    const run = (async () => {
      try {
        await refreshMetadata(tabId, buffer);

        while (buffer.message.length > 0) {
          const batch = buffer.message.slice(0, CHAT_BATCH_SIZE);

          buffer.streamId = await processChatBatch(buffer.stream, batch);
          buffer.message.splice(0, batch.length);
        }
      } catch (error) {
        console.error("Batch processing failed:", error);
      } finally {
        flushing.delete(buffer);
      }
    })();

    flushing.set(buffer, run);

    return run;
  };

  const releaseBuffer = (tabId: number) => {
    const buffer = chatBuffers.get(tabId);

    if (!buffer) return;

    chatBuffers.delete(tabId);
    void flushBuffer(tabId, buffer);
  };

  const getBuffer = (tabId: number, stream: IStreamContext) => {
    const existing = chatBuffers.get(tabId);

    if (existing && isSameStream(existing.stream, stream)) return existing;

    releaseBuffer(tabId);

    const buffer: IChatBuffer = { stream, message: [] };

    chatBuffers.set(tabId, buffer);
    void refreshMetadata(tabId, buffer);

    return buffer;
  };

  const getExistingBuffer = (tabId: number) => {
    return chatBuffers.get(tabId);
  };

  const flushPendingChat = async (stream: TStreamKey) => {
    const flushes = [...chatBuffers]
      .filter(([, buffer]) => isSameStream(buffer.stream, stream))
      .map(([tabId, buffer]) => flushBuffer(tabId, buffer));

    await Promise.all(flushes);
  };

  const flushAll = () => {
    for (const [tabId, buffer] of chatBuffers) {
      void flushBuffer(tabId, buffer);
    }
  };

  return {
    getBuffer,
    getExistingBuffer,
    flushBuffer,
    releaseBuffer,
    flushPendingChat,
    flushAll,
  };
};
