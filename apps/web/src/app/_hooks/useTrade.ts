"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { getBase58Decoder } from "@solana/kit";
import { useState } from "react";
import type { TradeInput } from "../../server/api/routers/trade";
import { api } from "../../trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export type ClientTradeInput = Omit<TradeInput, "walletAddress">;

export const useTrade = () => {
	const utils = api.useUtils();

	const [isPending, setIsPending] = useState<boolean>(false);

	const { address, wallet } = usePhixWallet();

	const { signAndSendTransaction } = useSignAndSendTransaction();

	const { mutateAsync: prepareTrade } = api.trade.prepareTrade.useMutation();

	const { mutateAsync: confirmTrade } = api.trade.confirmTrade.useMutation();

	const executeTrade = async (data: ClientTradeInput) => {
		const { amount, direction, marketPda } = data;

		if (!wallet || !address) {
			throw new Error("Wallet not connected");
		}

		setIsPending(true);

		try {
			const result = await prepareTrade({
				amount,
				direction,
				marketPda,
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

			await confirmTrade({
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

				utils.market.getOnChainMarket.invalidate({
					marketPda,
				}),

				utils.market.getPriceHistory.invalidate({
					marketPda,
				}),
			]);

			return { signature: signatureBase58, confirmed: true };
		} finally {
			setIsPending(false);
		}
	};

	return {
		isPending,
		executeTrade,
	};
};
