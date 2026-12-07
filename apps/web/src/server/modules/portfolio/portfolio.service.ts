import { inArray } from "drizzle-orm";
import { db } from "../../db";
import { markets } from "../../db/schema";
import { getOnChainMarketData } from "../../solana/market-data";
import { getClaimsByWallet } from "../claims/claim.repository";
import { getMarketsByIds } from "../market/market.repository";
import { getTradesByWalletAddress } from "../trades/trade.repository";

interface IPortfolioPosition {
	marketId: string;
	side: "YES" | "NO";
	shares: bigint;
	investedCost: bigint;
	realizedPnL: bigint;
	totalInvested: bigint;
	totalReceived: bigint;
}

interface IMarketWisePosition {
	marketId: string;
	yes: IPortfolioPosition | null;
	no: IPortfolioPosition | null;
}

export const getPortfolioPositions = async (walletAddress: string) => {
	const [allTrades, allClaims] = await Promise.all([
		getTradesByWalletAddress(walletAddress),
		getClaimsByWallet(walletAddress),
	]);

	const sortedTrades = [...allTrades].sort(
		(a, b) => a.executedAt.getTime() - b.executedAt.getTime(),
	);

	const positions = new Map<string, IPortfolioPosition>();

	let totalRealizedPnL = 0n;
	let totalClaimed = 0n;

	const pnlEvents: {
		timestamp: Date;
		pnl: bigint;
	}[] = [];

	for (const trade of sortedTrades) {
		const key = `${trade.marketId}:${trade.side}`;

		if (trade.amountIn <= 0n || trade.amountOut <= 0n) {
			throw new Error(`Invalid trade amounts: ${trade.signature}`);
		}

		const position: IPortfolioPosition = positions.get(key) ?? {
			marketId: trade.marketId,
			side: trade.side,
			shares: 0n,
			investedCost: 0n,
			realizedPnL: 0n,
			totalInvested: 0n,
			totalReceived: 0n,
		};

		if (trade.type === "BUY") {
			position.shares += trade.amountOut;
			position.investedCost += trade.amountIn;
			position.totalInvested += trade.amountIn;
		}

		if (trade.type === "SELL") {
			if (trade.amountIn > position.shares) {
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
			position.totalReceived += trade.amountOut;

			totalRealizedPnL += realizedPnL;

			pnlEvents.push({
				timestamp: trade.executedAt,
				pnl: realizedPnL,
			});
		}

		positions.set(key, position);
	}

	for (const claim of allClaims) {
		const key = `${claim.marketId}:${claim.side}`;

		const position = positions.get(key);

		const burnedShares = claim.winningTokensBurned;

		if (
			!position ||
			burnedShares <= 0n ||
			claim.amountClaimed <= 0n ||
			burnedShares > position.shares
		) {
			throw new Error(
				`Incomplete or invalid claim history for position: ${key}`,
			);
		}

		const claimedCost =
			(position.investedCost * burnedShares) / position.shares;

		const realizedPnL = claim.amountClaimed - claimedCost;

		position.shares -= burnedShares;
		position.investedCost -= claimedCost;
		position.realizedPnL += realizedPnL;
		position.totalReceived += claim.amountClaimed;

		totalClaimed += claim.amountClaimed;
		totalRealizedPnL += realizedPnL;

		pnlEvents.push({
			timestamp: claim.executedAt,
			pnl: realizedPnL,
		});
	}

	const marketIds = [
		...new Set(
			Array.from(positions.values()).map((position) => position.marketId),
		),
	];

	const markets = await getMarketsByIds(marketIds);

	const marketMap = new Map(markets.map((market) => [market.id, market]));

	for (const position of positions.values()) {
		const market = marketMap.get(position.marketId);

		if (
			market?.status !== "resolved" ||
			!market.resolvedAt ||
			(market.outcome !== "yes" && market.outcome !== "no") ||
			position.shares <= 0n
		) {
			continue;
		}

		const winningSide = market.outcome === "yes" ? "YES" : "NO";

		if (position.side === winningSide) continue;

		const realizedLoss = -position.investedCost;

		position.realizedPnL += realizedLoss;
		position.investedCost = 0n;
		position.shares = 0n;

		totalRealizedPnL += realizedLoss;

		pnlEvents.push({
			timestamp: market.resolvedAt,
			pnl: realizedLoss,
		});
	}

	let cumulativePnL = 0n;

	const pnlHistory = pnlEvents
		.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
		.map((event) => {
			cumulativePnL += event.pnl;

			return {
				timestamp: event.timestamp,
				pnl: cumulativePnL,
			};
		});

	return {
		positions: Array.from(positions.values()),
		totalRealizedPnL,
		totalClaimed,
		pnlHistory,
	};
};

export const getUnsettledInvestment = async (walletAddress: string) => {
	const positions = await getMarketWisePositions(walletAddress);

	return positions
		.filter(
			(position) =>
				position.status === "active" ||
				position.status === "awaitingResolution",
		)
		.reduce((total, position) => total + position.remainingCost, 0n);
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
			status: markets.status,
			outcome: markets.outcome,
		})
		.from(markets)
		.where(inArray(markets.id, marketIds));

	const marketRecordMap = new Map(
		marketRecords.map((market) => [market.id, market]),
	);

	const marketDataMap = new Map(
		await Promise.all(
			marketRecords
				.filter((market) => market.status !== "resolved")
				.map(async (market) => {
					const data = await getOnChainMarketData(market.marketPda);

					return [market.id, data] as const;
				}),
		),
	);

	const PRICE_SCALE = 1_000_000_000n;

	let totalUnrealizedPnL = 0n;

	for (const position of activePositions) {
		const marketRecord = marketRecordMap.get(position.marketId);

		if (!marketRecord) {
			return null;
		}

		let price: number | null;

		if (marketRecord.status === "resolved") {
			if (marketRecord.outcome !== "yes" && marketRecord.outcome !== "no") {
				return null;
			}

			price = position.side.toLowerCase() === marketRecord.outcome ? 1 : 0;
		} else {
			const market = marketDataMap.get(position.marketId);

			if (!market) {
				return null;
			}

			price = position.side === "YES" ? market.yesPrice : market.noPrice;
		}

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

export const getMarketWisePositions = async (walletAddress: string) => {
	const { positions } = await getPortfolioPositions(walletAddress);

	const marketPositions = new Map<string, IMarketWisePosition>();

	for (const position of positions) {
		const marketPosition: IMarketWisePosition = marketPositions.get(
			position.marketId,
		) ?? {
			marketId: position.marketId,
			yes: null,
			no: null,
		};

		if (position.side === "YES") {
			marketPosition.yes = position;
		} else {
			marketPosition.no = position;
		}

		marketPositions.set(position.marketId, marketPosition);
	}

	const groupedPositions = Array.from(marketPositions.values());

	if (groupedPositions.length === 0) {
		return [];
	}

	const marketIds = groupedPositions.map((position) => position.marketId);

	const marketRecords = await db
		.select({
			id: markets.id,
			marketPda: markets.marketPda,
			question: markets.question,
			status: markets.status,
			expiresAt: markets.expiresAt,
			outcome: markets.outcome,
		})
		.from(markets)
		.where(inArray(markets.id, marketIds));

	const marketMap = new Map(marketRecords.map((market) => [market.id, market]));

	const now = Date.now();

	return groupedPositions.map((position) => {
		const market = marketMap.get(position.marketId);

		if (!market) {
			throw new Error("Position market not found");
		}

		const totalShares =
			(position.yes?.shares ?? 0n) + (position.no?.shares ?? 0n);

		const totalInvested =
			(position.yes?.totalInvested ?? 0n) + (position.no?.totalInvested ?? 0n);

		const totalReceived =
			(position.yes?.totalReceived ?? 0n) + (position.no?.totalReceived ?? 0n);

		const realizedPnL =
			(position.yes?.realizedPnL ?? 0n) + (position.no?.realizedPnL ?? 0n);

		const remainingCost =
			(position.yes?.investedCost ?? 0n) + (position.no?.investedCost ?? 0n);

		const status =
			totalShares === 0n
				? ("closed" as const)
				: market.status === "resolved"
					? ("resolved" as const)
					: market.status === "active" && market.expiresAt.getTime() > now
						? ("active" as const)
						: ("awaitingResolution" as const);

		const yesAverageEntry =
			position.yes && position.yes.shares > 0n
				? Number(position.yes.investedCost) / Number(position.yes.shares)
				: null;

		const noAverageEntry =
			position.no && position.no.shares > 0n
				? Number(position.no.investedCost) / Number(position.no.shares)
				: null;

		const realizedReturnPercentage =
			status === "closed" && totalInvested > 0n
				? (Number(realizedPnL) / Number(totalInvested)) * 100
				: null;

		const claimableWinnings =
			market.status === "resolved"
				? market.outcome === "yes"
					? (position.yes?.shares ?? 0n)
					: market.outcome === "no"
						? (position.no?.shares ?? 0n)
						: 0n
				: 0n;

		const isClaimable = claimableWinnings > 0n;

		return {
			...position,
			market,
			totalShares,
			totalInvested,
			totalReceived,
			realizedPnL,
			remainingCost,
			status,
			yesAverageEntry,
			noAverageEntry,
			realizedReturnPercentage,
			claimableWinnings,
			isClaimable,
		};
	});
};

export const getPositionsOverview = async (walletAddress: string) => {
	const positions = await getMarketWisePositions(walletAddress);

	let active = 0;
	let awaitingResolution = 0;
	let closed = 0;
	let claimable = 0;

	for (const position of positions) {
		switch (position.status) {
			case "active":
				active++;
				break;

			case "closed":
				closed++;
				break;

			case "awaitingResolution":
				awaitingResolution++;
				break;

			case "resolved":
				if (position.isClaimable) {
					claimable++;
				}
				break;
		}
	}

	return {
		active,
		awaitingResolution,
		closed,
		claimable,
	};
};
