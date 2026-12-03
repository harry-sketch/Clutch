import type { IChatMessage } from "@phix/shared";
import { db } from "@web/server/db";
import { chatMessages } from "@web/server/db/schema";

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
