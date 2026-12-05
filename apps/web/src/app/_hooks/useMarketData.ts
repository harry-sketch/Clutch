import { api } from "@web/trpc/react";

export const useMarketData = (marketPda: string) => {
  return api.market.getOnChainMarket.useQuery(
    { marketPda },
    { refetchInterval: 10000, enabled: !!marketPda },
  );
};
