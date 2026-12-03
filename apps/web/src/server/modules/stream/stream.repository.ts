import type { TPlatform } from "@phix/shared";
import { and, eq } from "drizzle-orm";
import { db } from "@web/server/db/index";
import { streams } from "@web/server/db/schema";

export const findStream = async (platform: TPlatform, identifier: string) => {
  const existingStreams = await db
    .select()
    .from(streams)
    .where(
      and(eq(streams.platform, platform), eq(streams.identifier, identifier)),
    )
    .limit(1);

  return existingStreams[0] ?? null;
};

export const createStream = async (
  platform: TPlatform,
  identifier: string,
  title?: string | null,
  channelName?: string | null,
) => {
  const stream = await db
    .insert(streams)
    .values({
      platform,
      identifier,
      channelName: channelName ?? null,
      title: title ?? null,
    })
    .onConflictDoNothing()
    .returning();

  return stream[0] ?? null;
};

export const updateStreamMetadata = async (
  streamId: string,
  title?: string | null,
  channelName?: string | null,
) => {
  const result = await db
    .update(streams)
    .set({
      title: title ?? null,
      channelName: channelName ?? null,
    })
    .where(eq(streams.id, streamId))
    .returning();

  return result[0] ?? null;
};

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
