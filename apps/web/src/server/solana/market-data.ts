import { i80f48ToNumber, poolValue, priceFromReserves } from "@pm-amm/sdk";
import { getMarket } from "./market";

export const getOnChainMarketData = async (marketPda: string) => {
	const market = await getMarket(marketPda);

	if (!market) return null;

	const now = Math.floor(Date.now() / 1000);
	const endTs = market.endTs.toNumber();
	const lastAccrualTs = market.lastAccrualTs.toNumber();

	const lZero = i80f48ToNumber(market.lZero);

	const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));
	const lLast = lZero * Math.sqrt(Math.max(endTs - lastAccrualTs, 1));

	const reserveYes = i80f48ToNumber(market.reserveYes) * (lEff / lLast);

	const reserveNo = i80f48ToNumber(market.reserveNo) * (lEff / lLast);

	const isActive = !market.resolved && endTs > now;

	const yesPrice =
		isActive && lEff > 0
			? priceFromReserves(reserveYes, reserveNo, lEff)
			: null;

	const noPrice = yesPrice === null ? null : 1 - yesPrice;

	const status = market.resolved
		? ("resolved" as const)
		: isActive
			? ("active" as const)
			: ("expired" as const);

	const rawLiquidity =
		isActive &&
		yesPrice !== null &&
		yesPrice > 0 &&
		yesPrice < 1 &&
		Number.isFinite(lEff)
			? poolValue(yesPrice, lEff)
			: null;

	const liquidity =
		rawLiquidity !== null && Number.isFinite(rawLiquidity)
			? rawLiquidity / 1_000_000
			: null;

	return {
		yesPrice,
		noPrice,
		probability: yesPrice === null ? null : yesPrice * 100,
		endTs,
		resolved: market.resolved,
		winningSide: market.winningSide,
		liquidity,
		volume: null,
		status,
	};
};
