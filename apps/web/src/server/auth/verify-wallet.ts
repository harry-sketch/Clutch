import { TRPCError } from "@trpc/server";
import { privyClient } from "./privy";

export const verifyWalletOwnership = async (
	userId: string,
	walletAddress: string,
) => {
	const user = await privyClient.users()._get(userId);

	const isOwner = user.linked_accounts.some(
		(account) =>
			account.type === "wallet" &&
			account.chain_type === "solana" &&
			account.address === walletAddress,
	);

	if (!isOwner) {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Wallet does not belong to the authenticated user",
		});
	}
};
