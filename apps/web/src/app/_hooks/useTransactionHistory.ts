import { api } from "@web/trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export const useTransactionHistory = () => {
	const { address, ready, authenticated, isConnected } = usePhixWallet();

	const {
		data,
		isLoading,
		isError,
		hasNextPage,
		fetchNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		refetch,
	} = api.portfolio.getTransactionHistory.useInfiniteQuery(
		{
			walletAddress: address ?? "",
			limit: 10,
		},
		{
			enabled: ready && authenticated && Boolean(address),
			getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
		},
	);

	const transactions = data?.pages.flatMap((page) => page.items) ?? [];

	return {
		transactions,
		isLoading: !ready || (isConnected && isLoading),
		isError,
		isConnected,
		hasNextPage,
		fetchNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		refetch,
	};
};
