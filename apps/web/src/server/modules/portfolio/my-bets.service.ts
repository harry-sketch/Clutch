import { eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { marketResolutions, markets, streams } from "../../db/schema";
import { getOnChainMarketData } from "../../solana/market-data";
import { getClaimsByWallet } from "../claims/claim.repository";
import { estimateResultDueAt } from "../market/result-timing";
import { getTradesByWalletAddress } from "../trades/trade.repository";
import { getMarketWisePositions } from "./portfolio.service";

/** Settled bets returned, most recently resolved first. Portfolio has the rest. */
export const MY_BETS_SETTLED_LIMIT = 20;

/**
 * Upper bound on on-chain price reads per request: one per live market the
 * wallet holds, soonest-closing first. Live bets past this show no price.
 */
export const MY_BETS_LIVE_PRICE_LIMIT = 20;

const MICRO = 1_000_000;

const toUsdc = (raw: bigint) => Number(raw) / MICRO;

/**
 * The wallet's bets grouped for the My bets page: live (trading open),
 * awaiting a result (trading closed, not resolved) and settled (resolved).
 *
 * Positions come from the portfolio's `getMarketWisePositions` (trades +
 * claims); this adds one DB join for stream / checkpoint / resolution data,
 * one trades read to know which sides were still held when trading closed
 * (portfolio zeroes losing sides at resolution), and a bounded number of
 * on-chain price reads for live markets only.
 */
export const getMyBets = async (walletAddress: string) => {
	const [positions, trades, claims] = await Promise.all([
		getMarketWisePositions(walletAddress),
		getTradesByWalletAddress(walletAddress),
		getClaimsByWallet(walletAddress),
	]);

	if (positions.length === 0) {
		return {
			live: [],
			awaiting: [],
			settled: [],
			settledTotal: 0,
			summary: { inProgress: 0, atStake: 0, claimable: 0 },
		};
	}

	// Shares held per market/side when trading closed: trades only, since
	// trades stop at expiry and claims/resolution happen afterwards.
	const heldAtClose = new Map<string, bigint>();

	for (const trade of trades) {
		const key = `${trade.marketId}:${trade.side}`;
		const delta = trade.type === "BUY" ? trade.amountOut : -trade.amountIn;
		heldAtClose.set(key, (heldAtClose.get(key) ?? 0n) + delta);
	}

	const claimedByMarket = new Map<string, bigint>();

	for (const claim of claims) {
		claimedByMarket.set(
			claim.marketId,
			(claimedByMarket.get(claim.marketId) ?? 0n) + claim.amountClaimed,
		);
	}

	const marketIds = positions.map((position) => position.marketId);

	const details = await db
		.select({
			id: markets.id,
			marketType: markets.marketType,
			observeAt: markets.observeAt,
			resolvedAt: markets.resolvedAt,
			stream: {
				platform: streams.platform,
				identifier: streams.identifier,
				title: streams.title,
				channelName: streams.channelName,
			},
			resolution: {
				outcome: marketResolutions.outcome,
				status: marketResolutions.status,
			},
		})
		.from(markets)
		.innerJoin(streams, eq(markets.streamId, streams.id))
		.leftJoin(marketResolutions, eq(markets.id, marketResolutions.marketId))
		.where(inArray(markets.id, marketIds));

	const detailMap = new Map(details.map((detail) => [detail.id, detail]));

	const toBase = (position: (typeof positions)[number]) => {
		const detail = detailMap.get(position.marketId);

		if (!detail) return null;

		const holdings = (["YES", "NO"] as const)
			.map((side) => {
				const data = side === "YES" ? position.yes : position.no;

				return {
					side,
					shares: data ? toUsdc(data.shares) : 0,
					cost: data ? toUsdc(data.investedCost) : 0,
					heldAtClose: toUsdc(
						heldAtClose.get(`${position.marketId}:${side}`) ?? 0n,
					),
				};
			})
			.filter((holding) => holding.shares > 0 || holding.heldAtClose > 0);

		return {
			marketId: position.marketId,
			marketPda: position.market.marketPda,
			question: position.market.question,
			marketType: detail.marketType,
			expiresAt: position.market.expiresAt,
			observeAt: detail.observeAt,
			stream: detail.stream,
			holdings,
			totalInvested: toUsdc(position.totalInvested),
			totalReceived: toUsdc(position.totalReceived),
			stake: toUsdc(position.remainingCost),
		};
	};

	type TBase = NonNullable<ReturnType<typeof toBase>>;

	const liveBase: TBase[] = [];
	const awaiting: (TBase & {
		resolution: (typeof details)[number]["resolution"];
		resultDueAt: Date;
	})[] = [];
	const settledAll: (TBase & {
		resolvedAt: Date | null;
		outcome: "yes" | "no" | "invalid" | null;
		result: "won" | "lost" | "invalid";
		payout: number;
		claimed: number;
		claimable: number;
		pnl: number;
	})[] = [];

	for (const position of positions) {
		const base = toBase(position);
		const detail = detailMap.get(position.marketId);

		if (!base || !detail) continue;

		if (position.status === "active") {
			liveBase.push(base);
			continue;
		}

		if (position.status === "awaitingResolution") {
			awaiting.push({
				...base,
				resolution: detail.resolution,
				resultDueAt: estimateResultDueAt({
					marketType: detail.marketType,
					expiresAt: position.market.expiresAt,
					observeAt: detail.observeAt,
				}),
			});
			continue;
		}

		if (position.market.status !== "resolved") continue;

		// Only bets still held when trading closed settle; positions sold out
		// before the close stay in Portfolio's history.
		const wasHeld = base.holdings.some((holding) => holding.heldAtClose > 0);

		if (!wasHeld) continue;

		const claimed = toUsdc(claimedByMarket.get(position.marketId) ?? 0n);
		const claimable = toUsdc(position.claimableWinnings);
		const payout = claimed + claimable;
		const outcome = position.market.outcome;

		settledAll.push({
			...base,
			resolvedAt: detail.resolvedAt,
			outcome,
			result:
				outcome !== "yes" && outcome !== "no"
					? "invalid"
					: payout > 0
						? "won"
						: "lost",
			payout,
			claimed,
			claimable,
			pnl: base.totalReceived + claimable - base.totalInvested,
		});
	}

	liveBase.sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime());

	const pricedPdas = new Set(
		liveBase.slice(0, MY_BETS_LIVE_PRICE_LIMIT).map((bet) => bet.marketPda),
	);

	const priceResults = await Promise.allSettled(
		[...pricedPdas].map(async (marketPda) => {
			const data = await getOnChainMarketData(marketPda);
			return [marketPda, data] as const;
		}),
	);

	const prices = new Map<string, { yesPrice: number; noPrice: number }>();

	for (const result of priceResults) {
		if (result.status !== "fulfilled") continue;

		const [marketPda, data] = result.value;

		if (
			data?.yesPrice != null &&
			data.noPrice != null &&
			Number.isFinite(data.yesPrice) &&
			Number.isFinite(data.noPrice)
		) {
			prices.set(marketPda, { yesPrice: data.yesPrice, noPrice: data.noPrice });
		}
	}

	const live = liveBase.map((bet) => {
		const price = prices.get(bet.marketPda) ?? null;

		const holdings = bet.holdings
			.filter((holding) => holding.shares > 0)
			.map((holding) => {
				const sidePrice =
					price === null
						? null
						: holding.side === "YES"
							? price.yesPrice
							: price.noPrice;

				return {
					...holding,
					price: sidePrice,
					value: sidePrice === null ? null : holding.shares * sidePrice,
				};
			});

		const value = holdings.every((holding) => holding.value !== null)
			? holdings.reduce((total, holding) => total + (holding.value ?? 0), 0)
			: null;

		return { ...bet, holdings, value };
	});

	awaiting.sort((a, b) => a.resultDueAt.getTime() - b.resultDueAt.getTime());

	settledAll.sort(
		(a, b) =>
			(b.resolvedAt ?? b.expiresAt).getTime() -
			(a.resolvedAt ?? a.expiresAt).getTime(),
	);

	const inProgress = [...live, ...awaiting];

	return {
		live,
		awaiting: awaiting.map((bet) => ({
			...bet,
			holdings: bet.holdings.filter((holding) => holding.shares > 0),
		})),
		settled: settledAll.slice(0, MY_BETS_SETTLED_LIMIT),
		settledTotal: settledAll.length,
		summary: {
			inProgress: inProgress.length,
			atStake: inProgress.reduce((total, bet) => total + bet.stake, 0),
			claimable: settledAll.reduce((total, bet) => total + bet.claimable, 0),
		},
	};
};
