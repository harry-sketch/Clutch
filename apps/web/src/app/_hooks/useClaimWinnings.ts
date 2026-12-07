"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import { useState } from "react";
import { api } from "../../trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export const useClaimWinnings = () => {
	const utils = api.useUtils();

	const [isPending, setIsPending] = useState(false);

	const { address, wallet } = usePhixWallet();

	const { signAndSendTransaction } = useSignAndSendTransaction();

	const { mutateAsync: prepareClaim } = api.claim.prepareClaim.useMutation();

	const { mutateAsync: confirmClaim } = api.claim.confirmClaim.useMutation();

	const executeClaim = async (marketId: string, marketPda: string) => {
		if (!wallet || !address) {
			throw new Error("Wallet not connected");
		}

		setIsPending(true);

		try {
			const result = await prepareClaim({
				marketId,
				walletAddress: address,
			});

			const transaction = Uint8Array.from(atob(result.transaction), (char) =>
				char.charCodeAt(0),
			);

			const { signature } = await signAndSendTransaction({
				transaction,
				wallet,
				chain: "solana:devnet",
			});

			const signatureBase58 = getBase58Decoder().decode(signature);

			const claim = await confirmClaim({
				marketId,
				signature: signatureBase58,
				blockhash: result.blockhash,
				lastValidBlockHeight: result.lastValidBlockHeight,
				walletAddress: address,
			});

			await Promise.all([
				utils.wallet.getBalance.invalidate({ address }),
				utils.claim.getByMarket.invalidate({
					marketId,
					walletAddress: address,
				}),
				utils.wallet.getMarketTokenBalances.invalidate({
					walletAddress: address,
					marketPda,
				}),
			]);

			return claim;
		} finally {
			setIsPending(false);
		}
	};

	return {
		isPending,
		executeClaim,
	};
};
