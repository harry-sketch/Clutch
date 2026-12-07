import type { IMarket } from "@phix/shared";
import type { MarketAccount } from "@pm-amm/sdk";
import { PublicKey } from "@solana/web3.js";
import { pmAmmClient } from "./client";
import { MAX_MARKET_NAME_BYTES, MIN_MARKET_DURATION } from "./constants";

export const createMarket = async (
	name: string,
	durationSecs: number,
	initialPriceBps: number,
	depositUsdc: number,
) => {
	const nameBytes = Buffer.byteLength(name, "utf8");

	if (!name.trim() || nameBytes > MAX_MARKET_NAME_BYTES) {
		throw new Error("Invalid market name");
	}

	if (!Number.isInteger(durationSecs) || durationSecs < MIN_MARKET_DURATION) {
		throw new Error("Market duration must be at least 300 seconds");
	}

	if (
		!Number.isInteger(initialPriceBps) ||
		initialPriceBps < 100 ||
		initialPriceBps > 9900
	) {
		throw new Error("Initial price must be between 100 and 9900 BPS");
	}

	if (!Number.isFinite(depositUsdc) || depositUsdc <= 0) {
		throw new Error("Invalid initial liquidity");
	}

	const response = await pmAmmClient.send.createMarket({
		name,
		durationSecs,
		initialPriceBps,
		depositUsdc,
	});

	return response;
};

export const getMarket = async (
	marketPda: string,
): Promise<MarketAccount | null> => {
	const marketPublicKey = new PublicKey(marketPda);

	const market = await pmAmmClient.fetchMarket(marketPublicKey);

	return market ?? null;
};

export const prepareMarketParams = (market: IMarket) => {
	const expiresAt = Date.parse(market.expiresAt);
	const now = Date.now();

	const durationSecs = Math.floor((expiresAt - now) / 1000);

	if (!Number.isFinite(durationSecs)) {
		throw new Error("Invalid market expiration");
	}

	if (durationSecs < MIN_MARKET_DURATION) {
		throw new Error(
			`Market duration must be at least ${MIN_MARKET_DURATION} seconds`,
		);
	}

	const name = market.onChainName.trim();
	const nameBytes = Buffer.byteLength(name, "utf8");

	if (!name || nameBytes > MAX_MARKET_NAME_BYTES) {
		throw new Error("Invalid on-chain market name");
	}

	return {
		name,
		durationSecs,
		initialPriceBps: 5000,
		depositUsdc: 10,
	};
};

export const resolveMarketOnChain = async (
	marketPda: string,
	outcome: "YES" | "NO",
) => {
	const address = new PublicKey(marketPda);
	const market = await getMarket(marketPda);

	if (!market) {
		throw new Error("On-Chain market not found");
	}

	const winningSide = outcome === "YES" ? 1 : 2;

	if (market.resolved) {
		if (market.winningSide !== winningSide) {
			throw new Error("On-chain outcome mismatch");
		}

		return {
			signature: null,
			alreadyResolved: true,
		};
	}

	if (!market.authority.equals(pmAmmClient.walletPubkey())) {
		throw new Error("Unauthorized market authority");
	}

	if (market.endTs.toNumber() > Math.floor(Date.now() / 1000)) {
		throw new Error("On-chain market has not expired");
	}

	const signature = await pmAmmClient.send.resolveMarket(
		address,
		outcome === "YES" ? "yes" : "no",
	);

	const resolvedMarket = await getMarket(marketPda);

	if (!resolvedMarket?.resolved || resolvedMarket.winningSide !== winningSide) {
		throw new Error("Market settlement could not be verified");
	}

	return {
		signature,
		alreadyResolved: false,
	};
};
