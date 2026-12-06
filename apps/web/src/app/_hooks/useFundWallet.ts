import { api } from "../../trpc/react";

export const useFundWallet = () => {
	const utils = api.useUtils();

	return api.wallet.fundWallet.useMutation({
		onSuccess: async (_, variables) => {
			await utils.wallet.getBalance.invalidate({
				address: variables.address,
			});
		},
	});
};
