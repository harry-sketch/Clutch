"use client";

import { api } from "@web/trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export const usePortfolioClaimHistory = () => {
	const { address, ready, authenticated, isConnected } = usePhixWallet();

	const { data, isLoading, isError, refetch } =
		api.portfolio.getClaimHistory.useQuery(
			{ walletAddress: address ?? "" },
			{ enabled: ready && authenticated && Boolean(address) },
		);

	return {
		claims: data ?? [],
		totalClaims: data?.length ?? 0,
		isLoading: !ready || (isConnected && isLoading),
		isError,
		isConnected,
		refetch,
	};
};
