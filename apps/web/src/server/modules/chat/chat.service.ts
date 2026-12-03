import { findOrCreateStream } from "../stream/stream.service";
import { insertChatMessages } from "./chat.repository";
import type { TChatIngestion } from "./chat.schema";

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
