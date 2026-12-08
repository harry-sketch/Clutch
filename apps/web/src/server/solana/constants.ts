import { PublicKey } from "@solana/web3.js";

export const PROGRAM_ID = new PublicKey(
	"GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y",
);

export const MOCK_USDC_MINT = new PublicKey(
	"3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ",
);

export const USDC_DECIMALS = 6;
export const MIN_MARKET_DURATION = 600;
/**
 * Shortest duration verified against the pm-AMM program on Devnet
 * (540s accepted, 60s rejected with InvalidDuration).
 */
export const MIN_VERIFIED_MARKET_DURATION = 540;
export const MAX_MARKET_NAME_BYTES = 64;
