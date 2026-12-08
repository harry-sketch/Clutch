import type { IStream, TAiStreamType, TPlatform } from "@phix/shared";
import { db } from "@web/server/db/index";
import { streams } from "@web/server/db/schema";
import { and, eq } from "drizzle-orm";

export const findStream = async (
	platform: TPlatform,
	identifier: string,
): Promise<IStream | null> => {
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

export const findStreamById = async (
	streamId: string,
): Promise<TAiStreamType | null> => {
	const stream = await db
		.select({
			id: streams.id,
			platform: streams.platform,
			title: streams.title,
			channelName: streams.channelName,
		})
		.from(streams)
		.where(eq(streams.id, streamId));

	return stream[0] ?? null;
};

export const findStreamKeyById = async (streamId: string) => {
	const [stream] = await db
		.select({
			id: streams.id,
			platform: streams.platform,
			identifier: streams.identifier,
		})
		.from(streams)
		.where(eq(streams.id, streamId))
		.limit(1);

	return stream ?? null;
};
