import { getRecentChatMessages } from "../../modules/chat/chat.repository";
import { findStreamById } from "../../modules/stream/stream.repository";
import type { TPhixState } from "../state";

export const contextNode = async (state: TPhixState) => {
  const streamId = state.streamId;

  const [messages, stream] = await Promise.all([
    getRecentChatMessages(streamId, 100),
    findStreamById(streamId),
  ]);

  if (!stream) {
    throw new Error("Stream not found");
  }

  if (messages.length === 0) {
    throw new Error("Not enough chat context to generate insights yet");
  }

  return { messages, stream };
};
