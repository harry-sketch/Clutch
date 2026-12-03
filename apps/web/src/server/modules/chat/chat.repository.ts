import type { IChatMessage } from "@phix/shared";
import { db } from "@web/server/db";
import { chatMessages } from "@web/server/db/schema";
import { findOrCreateStream } from "../stream/stream.repository";
import type { TChatIngestion } from "./chat.schema";

export const insertChatMessages = async (
  streamId: string,
  messages: IChatMessage[],
) => {
  if (messages.length === 0) return;

  const mappedMsgs = messages.map((msg) => ({
    streamId,
    messageId: msg.id,
    author: msg.author,
    message: msg.message,
    timestamp: msg.timestamp,
  }));

  await db
    .insert(chatMessages)
    .values(mappedMsgs)
    .onConflictDoNothing({
      target: [chatMessages.streamId, chatMessages.messageId],
    });
};

export const ingestChatMessages = async (data: TChatIngestion) => {
  const stream = await findOrCreateStream(
    data.platform,
    data.identifier,
    data.title,
    data.channelName,
  );

  await insertChatMessages(stream.id, data.messages);

  return {
    success: true,
    streamId: stream.id,
    receivedCount: data.messages.length,
  };
};
