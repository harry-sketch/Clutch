import { inArray } from "drizzle-orm";
import { db } from "../../db";
import { markets } from "../../db/schema";
import { getOnChainMarketData } from "../../solana/market-data";
import { getTradesByWalletAddress } from "../trades/trade.repository";

interface IPortfolioPosition {
	marketId: string;
	side: "YES" | "NO";
	shares: bigint;
	investedCost: bigint;
	realizedPnL: bigint;
}
export const getPortfolioPositions = async (walletAddress: string) => {
	const allTrades = await getTradesByWalletAddress(walletAddress);

	const sortedTrades = [...allTrades].sort(
		(a, b) => a.executedAt.getTime() - b.executedAt.getTime(),
	);

	const positions = new Map<string, IPortfolioPosition>();

	let totalRealizedPnL = 0n;

	const pnlHistory: {
		timestamp: Date;
		pnl: bigint;
	}[] = [];

	for (const trade of sortedTrades) {
		const key = `${trade.marketId}:${trade.side}`;

		const position = positions.get(key) ?? {
			marketId: trade.marketId,
			side: trade.side,
			shares: 0n,
			investedCost: 0n,
			realizedPnL: 0n,
		};

		if (trade.type === "BUY") {
			position.shares += trade.amountOut;
			position.investedCost += trade.amountIn;
		}

		if (trade.type === "SELL") {
			if (trade.amountIn <= 0n || trade.amountIn > position.shares) {
				throw new Error(
					`Incomplete or invalid trade history for position: ${key}`,
				);
			}

			const soldCost =
				(position.investedCost * trade.amountIn) / position.shares;

			const realizedPnL = trade.amountOut - soldCost;

			position.realizedPnL += realizedPnL;
			position.investedCost -= soldCost;
			position.shares -= trade.amountIn;

			totalRealizedPnL += realizedPnL;

			pnlHistory.push({
				timestamp: trade.executedAt,
				pnl: totalRealizedPnL,
			});

			position.realizedPnL += trade.amountOut - soldCost;
			position.investedCost -= soldCost;
			position.shares -= trade.amountIn;
		}

		positions.set(key, position);
	}

	return {
		positions: Array.from(positions.values()),
		totalRealizedPnL,
		pnlHistory,
	};
};

export const getUnsettledInvestment = async (walletAddress: string) => {
	const { positions } = await getPortfolioPositions(walletAddress);

	return positions
		.filter(({ shares }) => shares > 0n)
		.reduce((total, position) => total + position.investedCost, 0n);
};

export const getUnrealizedPnL = async (walletAddress: string) => {
	const { positions } = await getPortfolioPositions(walletAddress);

	const activePositions = positions.filter((position) => position.shares > 0n);

	if (activePositions.length === 0) {
		return 0n;
	}

	const marketIds = [
		...new Set(activePositions.map((position) => position.marketId)),
	];

	const marketRecords = await db
		.select({
			id: markets.id,
			marketPda: markets.marketPda,
		})
		.from(markets)
		.where(inArray(markets.id, marketIds));

	const marketDataMap = new Map(
		await Promise.all(
			marketRecords.map(async (market) => {
				const data = await getOnChainMarketData(market.marketPda);

				return [market.id, data] as const;
			}),
		),
	);

	const PRICE_SCALE = 1_000_000_000n;

	let totalUnrealizedPnL = 0n;

	for (const position of activePositions) {
		const market = marketDataMap.get(position.marketId);

		if (!market) {
			return null;
		}

		const price = position.side === "YES" ? market.yesPrice : market.noPrice;

		if (price === null || !Number.isFinite(price) || price < 0 || price > 1) {
			return null;
		}

		const scaledPrice = BigInt(Math.round(price * Number(PRICE_SCALE)));

		const currentValue = (position.shares * scaledPrice) / PRICE_SCALE;

		const unrealizedPnL = currentValue - position.investedCost;

		totalUnrealizedPnL += unrealizedPnL;
	}

	return totalUnrealizedPnL;
};

export const getPositionsOverview = async (walletAddress: string) => {
	const { positions } = await getPortfolioPositions(walletAddress);

	let active = 0;
	let awaitingResolution = 0;
	let closed = 0;

	const openPositions = positions.filter((position) => position.shares > 0n);

	closed = positions.filter((position) => position.shares === 0n).length;

	if (openPositions.length === 0) {
		return { active, awaitingResolution, closed };
	}

	const marketIds = [
		...new Set(openPositions.map((position) => position.marketId)),
	];

	const marketRecords = await db
		.select({
			id: markets.id,
			status: markets.status,
			expiresAt: markets.expiresAt,
		})
		.from(markets)
		.where(inArray(markets.id, marketIds));

	const marketMap = new Map(marketRecords.map((market) => [market.id, market]));

	const now = Date.now();

	for (const position of openPositions) {
		const market = marketMap.get(position.marketId);

		if (!market) {
			throw new Error("Position market not found");
		}

		if (market.status === "active" && market.expiresAt.getTime() > now) {
			active++;
		} else {
			awaitingResolution++;
		}
	}

	return {
		active,
		awaitingResolution,
		closed,
	};
};
