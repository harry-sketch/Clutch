import { api } from "@web/trpc/react";

export const useMarketData = (marketPda: string) => {
	return api.market.getOnChainMarket.useQuery(
		{ marketPda },
		{
			refetchInterval: (query) => {
				const market = query.state.data;

				return market?.status === "resolved" && market.outcome ? false : 10_000;
			},
			enabled: !!marketPda,
		},
	);
};
