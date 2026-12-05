import { api } from "../../trpc/react";

export const useMarketPriceHistory = (
  marketPda: string,
  period: "5M" | "15M" | "1H" | "ALL",
) => {
  return api.market.getPriceHistory.useQuery(
    { marketPda, period },
    { refetchInterval: 30_000, enabled: !!marketPda },
  );
};
