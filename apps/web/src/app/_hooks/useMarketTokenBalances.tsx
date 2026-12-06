import { api } from "../../trpc/react";

export const useMarketTokenBalances = (
  walletAddress: string | null,
  marketPda: string,
) => {
  return api.wallet.getMarketTokenBalances.useQuery(
    { walletAddress: walletAddress ?? "", marketPda },
    {
      refetchInterval: 30_000,
      enabled: Boolean(walletAddress && marketPda),
    },
  );
};
