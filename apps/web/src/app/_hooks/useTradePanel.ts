"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDebounce } from "./useDebounce";
import { usePhixWallet } from "./usePhixWallet";
import { useWalletBalance } from "./useWalletBalance";
import { useMarketData } from "./useMarketData";
import { useTradeQuote } from "./useTradeQuote";

export const useTradePanel = (marketPda: string) => {
  const searchParams = useSearchParams();

  const side = searchParams.get("side");

  const { address } = usePhixWallet();

  const [amount, setAmount] = useState("10");

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");

  const [selectedSide, setSelectedSide] = useState<"yes" | "no">(
    side === "no" ? "no" : "yes",
  );

  const debouncedAmount = useDebounce(amount, 500);

  const {
    data: balance,
    isLoading: isBalanceLoading,
    isError: isBalanceError,
  } = useWalletBalance(address);

  const { data, isError, isLoading, refetch } = useMarketData(marketPda);

  const status = data?.status;

  const isActive = status === "active";

  const yesPrice = data?.yesPrice;

  const noPrice = data?.noPrice;

  const selectedPrice = selectedSide === "yes" ? yesPrice : noPrice;

  const {
    data: quote,
    isFetching: isQuoteFetching,
    isError: isQuoteError,
  } = useTradeQuote(
    marketPda,
    selectedSide,
    tradeType,
    Number(debouncedAmount),
    isActive &&
      amount === debouncedAmount &&
      !isError &&
      Number.isFinite(Number(debouncedAmount)) &&
      Number(debouncedAmount) > 0,
  );

  const isQuotePending =
    amount !== debouncedAmount || (isQuoteFetching && !quote);

  const validQuote =
    isActive &&
    !isQuotePending &&
    !isQuoteError &&
    amount.trim() !== "" &&
    Number(amount) > 0
      ? quote
      : undefined;

  const potentialPayout =
    tradeType === "buy"
      ? (validQuote?.estimatedShares ?? null)
      : (validQuote?.estimatedUsdc ?? null);

  const showWalletBalance = tradeType === "buy" && Boolean(address);

  const availableBalance = showWalletBalance
    ? (balance?.mockUSDC ?? null)
    : null;

  return {
    selectedSide,
    setSelectedSide,
    tradeType,
    setTradeType,
    amount,
    setAmount,

    data,
    status,
    isActive,
    isLoading,
    isError,
    refetch,

    yesPrice,
    noPrice,
    selectedPrice,

    availableBalance,
    isBalanceLoading: showWalletBalance && isBalanceLoading,
    isBalanceError: showWalletBalance && isBalanceError,

    validQuote,
    isQuotePending,
    isQuoteError,
    isQuoteFetching,
    potentialPayout,
  };
};
