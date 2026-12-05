import "server-only";

import { getMarket } from "./market";
import { marketState, quoteSwap } from "./pm-amm-helpers";

interface Props {
  marketPda: string;
  side: "yes" | "no";
  tradeType: "buy" | "sell";
  amount: number;
}

const TOKEN_SCALE = 1_000_000;

const swapDirections = {
  buy: {
    yes: "usdcToYes",
    no: "usdcToNo",
  },
  sell: {
    yes: "yesToUsdc",
    no: "noToUsdc",
  },
} as const;

export const getTradeQuote = async ({
  marketPda,
  side,
  tradeType,
  amount,
}: Props) => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid trade amount");
  }

  const amountIn = Math.round(amount * TOKEN_SCALE);

  if (!Number.isSafeInteger(amountIn) || amountIn <= 0) {
    throw new Error("Invalid trade amount");
  }

  const market = await getMarket(marketPda);

  if (!market) {
    throw new Error("Market not found");
  }

  const now = Math.floor(Date.now() / 1000);

  const state = marketState(market, now);

  if (state.resolved || state.expired) {
    throw new Error("Market is closed");
  }

  if (!Number.isFinite(state.lEff) || state.lEff <= 0) {
    throw new Error("Insufficient market liquidity");
  }

  const direction = swapDirections[tradeType][side];

  const quote = quoteSwap(market, direction, amountIn, now);

  if (!Number.isSafeInteger(quote.out) || quote.out <= 0) {
    throw new Error("Unable to generate trade quote");
  }

  return {
    side,
    tradeType,
    direction,
    estimatedShares: tradeType === "buy" ? quote.out / TOKEN_SCALE : null,
    estimatedUsdc: tradeType === "sell" ? quote.out / TOKEN_SCALE : null,
    fee: quote.fee / TOKEN_SCALE,
    averagePrice:
      tradeType === "buy" ? amountIn / quote.out : quote.out / amountIn,
  };
};
