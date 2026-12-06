import { api } from "@web/trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export const usePortfolioPositions = () => {
	const { address, ready, authenticated, isConnected } = usePhixWallet();

	const { data, isLoading, isError, refetch } =
		api.portfolio.getMarketWisePositions.useQuery(
			{
				walletAddress: address ?? "",
			},
			{
				enabled: ready && authenticated && Boolean(address),
			},
		);

	return {
		positions: data ?? [],
		totalPositions: data?.length ?? 0,
		isLoading: !ready || (isConnected && isLoading),
		isError,
		isConnected,
		refetch,
	};
};
