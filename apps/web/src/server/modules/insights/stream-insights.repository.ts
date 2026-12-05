import { eq } from "drizzle-orm";
import type { TAnalysis } from "../../agents/schemas";
import { db } from "../../db";
import { streamInsights } from "../../db/schema";

export const upsertStreamInsights = async ({
	streamId,
	analysis,
}: {
	streamId: string;
	analysis: TAnalysis;
}) => {
	const insights = await db
		.insert(streamInsights)
		.values({
			analysis,
			streamId,
		})
		.onConflictDoUpdate({
			target: streamInsights.streamId,
			set: {
				analysis,
				updatedAt: new Date(),
			},
		})
		.returning();

	return insights[0];
};

export const getStreamInsights = async ({ streamId }: { streamId: string }) => {
	const insights = await db
		.select()
		.from(streamInsights)
		.where(eq(streamInsights.streamId, streamId));

	return insights[0] ?? null;
};
