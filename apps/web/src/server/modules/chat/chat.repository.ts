import type { IChatMessage } from "@phix/shared";
import { db } from "@web/server/db";
import { chatMessages } from "@web/server/db/schema";
import { desc, eq, gte } from "drizzle-orm";
import { autoGenerateInsights } from "../../agents";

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

export const getRecentChatMessages = async (
	streamId: string,
	limit: number = 100,
) => {
	const messages = await db
		.select({
			id: chatMessages.id,
			author: chatMessages.author,
			message: chatMessages.message,
			timestamp: chatMessages.timestamp,
		})
		.from(chatMessages)
		.where(eq(chatMessages.streamId, streamId))
		.limit(limit)
		.orderBy(desc(chatMessages.createdAt));

	return messages;
};

export const getRecentlyActiveStreamIds = async () => {
	const cutoff = new Date(Date.now() - 2 * 60 * 1000);

	const activeStreams = await db
		.selectDistinct({
			streamId: chatMessages.streamId,
		})
		.from(chatMessages)
		.where(gte(chatMessages.createdAt, cutoff));

	return activeStreams.map(({ streamId }) => streamId);
};

export const processActiveStreams = async () => {
	const streamIds = await getRecentlyActiveStreamIds();

	for (const streamId of streamIds) {
		try {
			const result = await autoGenerateInsights(streamId);

			if (!result) continue;

			console.info("[insights] Auto generation completed", {
				streamId,
				marketsCreated: result.markets.length,
			});
		} catch (error) {
			console.error("[insights] Auto generation failed", {
				streamId,
				error,
			});
		}
	}
};
