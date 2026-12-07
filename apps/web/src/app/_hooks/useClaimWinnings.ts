"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import { useRef, useState } from "react";
import { api } from "../../trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export const useClaimWinnings = () => {
	const utils = api.useUtils();

	const isExecutingRef = useRef<boolean>(false);

	const [isPending, setIsPending] = useState(false);

	const { address, wallet } = usePhixWallet();

	const { signAndSendTransaction } = useSignAndSendTransaction();

	const { mutateAsync: prepareClaim } = api.claim.prepareClaim.useMutation();

	const { mutateAsync: confirmClaim } = api.claim.confirmClaim.useMutation();

	const executeClaim = async (marketId: string, marketPda: string) => {
		if (!wallet || !address) {
			throw new Error("Wallet not connected");
		}

		if (isExecutingRef.current) {
			throw new Error("Claim already in progress");
		}

		isExecutingRef.current = true;
		setIsPending(true);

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
				utils.wallet.getMarketTokenBalances.invalidate({
					walletAddress: address,
					marketPda,
				}),
				utils.claim.getByMarket.invalidate({
					walletAddress: address,
					marketId,
				}),
				utils.portfolio.getMarketWisePositions.invalidate({
					walletAddress: address,
				}),
				utils.portfolio.getRealizedPnL.invalidate({
					walletAddress: address,
				}),
				utils.portfolio.getUnrealizedPnL.invalidate({
					walletAddress: address,
				}),
				utils.portfolio.getUnsettledInvestment.invalidate({
					walletAddress: address,
				}),

				utils.portfolio.getClaimHistory.invalidate({
					walletAddress: address,
				}),
				utils.portfolio.getPositionsOverview.invalidate({
					walletAddress: address,
				}),
			]);

			return claim;
		} finally {
			isExecutingRef.current = false;
			setIsPending(false);
		}
	};

	return {
		isPending,
		executeClaim,
	};
};
