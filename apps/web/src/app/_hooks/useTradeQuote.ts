import { api } from "../../trpc/react";

export const useTradeQuote = (
  marketPda: string,
  side: "yes" | "no",
  tradeType: "buy" | "sell",
  amount: number,
  isActive: boolean,
) => {
  return api.market.getTradeQuote.useQuery(
    {
      amount,
      marketPda,
      side,
      tradeType,
    },
    {
      enabled: isActive && !!marketPda && amount > 0 && Number.isFinite(amount),
      retry: false,
      refetchInterval: 10_000,
    },
  );
};
