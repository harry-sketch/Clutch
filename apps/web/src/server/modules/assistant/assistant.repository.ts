import { eq } from "drizzle-orm";
import type { TAssistantAnalysis } from "../../agents/schemas";
import { db } from "../../db";
import { marketAssistantAnalyses } from "../../db/schema";

type TRow = typeof marketAssistantAnalyses.$inferSelect;

const toDate = (value: Date | null) => (value ? new Date(value) : null);

// jsonb returns dates as ISO strings, so restore them to Date objects.
const toSavedAnalysis = ({ analysis, updatedAt }: TRow) => ({
	analysis: {
		...analysis,
		supportingYes: analysis.supportingYes.map((factor) => ({
			...factor,
			timestamp: toDate(factor.timestamp),
		})),
		supportingNo: analysis.supportingNo.map((factor) => ({
			...factor,
			timestamp: toDate(factor.timestamp),
		})),
		sources: analysis.sources.map((source) => ({
			...source,
			timestamp: toDate(source.timestamp),
		})),
		analyzedAt: new Date(analysis.analyzedAt),
	} satisfies TAssistantAnalysis,
	updatedAt,
});

export const upsertMarketAnalysis = async ({
	marketId,
	analysis,
}: {
	marketId: string;
	analysis: TAssistantAnalysis;
}) => {
	const [row] = await db
		.insert(marketAssistantAnalyses)
		.values({ marketId, analysis })
		.onConflictDoUpdate({
			target: marketAssistantAnalyses.marketId,
			set: { analysis, updatedAt: new Date() },
		})
		.returning();

	if (!row) throw new Error("Failed to save market analysis");

	return toSavedAnalysis(row);
};

export const getMarketAnalysis = async (marketId: string) => {
	const [row] = await db
		.select()
		.from(marketAssistantAnalyses)
		.where(eq(marketAssistantAnalyses.marketId, marketId));

	return row ? toSavedAnalysis(row) : null;
};
