import { api } from "../../trpc/react";

export const useClaimHistory = (
	walletAddress: string | null,
	marketId: string,
) => {
	return api.claim.getByMarket.useQuery(
		{
			marketId,
			walletAddress: walletAddress ?? "",
		},
		{
			enabled: Boolean(walletAddress && marketId),
		},
	);
};
