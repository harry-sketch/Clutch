import type { TPlatform } from "@phix/shared";
import {
  createStream,
  findStream,
  updateStreamMetadata,
} from "./stream.repository";

export const findOrCreateStream = async (
  platform: TPlatform,
  identifier: string,
  title?: string | null,
  channelName?: string | null,
) => {
  const existingStreams = await findStream(platform, identifier);

  if (existingStreams) {
    const needsUpdate =
      (!existingStreams.title && title) ||
      (!existingStreams.channelName && channelName);

    if (needsUpdate) {
      const updatedStream = await updateStreamMetadata(
        existingStreams.id,
        existingStreams.title ? undefined : title,
        existingStreams.channelName ? undefined : channelName,
      );

      return updatedStream ?? existingStreams;
    }

    return existingStreams;
  }

  const stream = await createStream(platform, identifier, title, channelName);

  if (stream) {
    return stream;
  }

  const againTriedStream = await findStream(platform, identifier);

  if (againTriedStream) {
    return againTriedStream;
  }

  throw new Error("Error in fetching or creating stream");
};
