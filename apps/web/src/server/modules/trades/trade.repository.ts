import { and, desc, eq, sum } from "drizzle-orm";
import { db } from "../../db";
import { trades } from "../../db/schema";

type ITradeData = typeof trades.$inferInsert;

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
