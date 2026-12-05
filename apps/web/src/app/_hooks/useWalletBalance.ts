import { api } from "../../trpc/react";

export const useWalletBalance = (address: string | null) => {
	return api.wallet.getBalance.useQuery(
		{ address: address ?? "" },
		{ refetchInterval: 30_000, enabled: Boolean(address) },
	);
};
