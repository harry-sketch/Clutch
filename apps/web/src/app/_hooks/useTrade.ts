"use client";

import { useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useState } from "react";
import type { TradeInput } from "../../server/api/routers/trade";
import { api } from "../../trpc/react";
import { usePhixWallet } from "./usePhixWallet";

export type ClientTradeInput = Omit<TradeInput, "walletAddress">;

export const useTrade = () => {
  const [isPending, setIsPending] = useState<boolean>(false);

  const { address, wallet } = usePhixWallet();

  const { signAndSendTransaction } = useSignAndSendTransaction();

  const { mutateAsync: prepareTrade } = api.trade.prepareTrade.useMutation();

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

      return { signature };
    } catch (error) {
      console.log("Error in preparing trade", error);
    } finally {
      setIsPending(false);
    }
  };

  return {
    isPending,
    executeTrade,
  };
};
