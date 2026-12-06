import { and, desc, eq, lt, or, sum } from "drizzle-orm";
import { db } from "../../db";
import { markets, trades } from "../../db/schema";

type ITradeData = typeof trades.$inferInsert;

interface IPaginatedTradesInput {
	walletAddress: string;
	limit?: number;
	cursor?: {
		executedAt: Date;
		id: string;
	} | null;
}

export const createTrade = async (tradeData: ITradeData) => {
	const data = await db
		.insert(trades)
		.values(tradeData)
		.onConflictDoNothing({
			target: trades.signature,
		})
		.returning();

	return data[0] ?? null;
};

export const getTradesByWalletAddress = async (walletAddress: string) => {
	const data = await db
		.select()
		.from(trades)
		.where(eq(trades.walletAddress, walletAddress))
		.orderBy(desc(trades.executedAt));

	return data;
};

export const getTotalInvestedByWalletAddress = async (
	walletAddress: string,
) => {
	const [data] = await db
		.select({
			totalInvested: sum(trades.amountIn),
		})
		.from(trades)
		.where(
			and(eq(trades.walletAddress, walletAddress), eq(trades.type, "BUY")),
		);

	return BigInt(data?.totalInvested ?? "0");
};

export const getPaginatedTradesByWalletAddress = async ({
	limit = 10,
	walletAddress,
	cursor,
}: IPaginatedTradesInput) => {
	const records = await db
		.select({
			id: trades.id,
			marketId: trades.marketId,
			question: markets.question,
			marketPda: markets.marketPda,
			signature: trades.signature,
			side: trades.side,
			type: trades.type,
			amountIn: trades.amountIn,
			amountOut: trades.amountOut,
			fee: trades.fee,
			executedAt: trades.executedAt,
		})
		.from(trades)
		.innerJoin(markets, eq(trades.marketId, markets.id))
		.where(
			and(
				eq(trades.walletAddress, walletAddress),
				cursor
					? or(
							lt(trades.executedAt, cursor.executedAt),
							and(
								eq(trades.executedAt, cursor.executedAt),
								lt(trades.id, cursor.id),
							),
						)
					: undefined,
			),
		)
		.orderBy(desc(trades.executedAt), desc(trades.id))
		.limit(limit + 1);

	const hasNextPage = records.length > limit;

	const items = records.slice(0, limit);

	const lastItem = items[items.length - 1];

	const nextCursor =
		hasNextPage && lastItem
			? {
					executedAt: lastItem.executedAt,
					id: lastItem.id,
				}
			: null;

	return {
		items,
		nextCursor,
	};
};
