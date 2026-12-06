"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDebounce } from "./useDebounce";
import { usePhixWallet } from "./usePhixWallet";
import { useWalletBalance } from "./useWalletBalance";
import { useMarketData } from "./useMarketData";
import { useTradeQuote } from "./useTradeQuote";
import { useTrade } from "./useTrade";

export const useTradePanel = (marketPda: string) => {
  const searchParams = useSearchParams();

  const side = searchParams.get("side");

  const [amount, setAmount] = useState("10");

  const [tradeError, setTradeError] = useState<string | null>(null);

  const [tradeSignature, setTradeSignature] = useState<string | null>(null);

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");

  const [selectedSide, setSelectedSide] = useState<"yes" | "no">(
    side === "no" ? "no" : "yes",
  );

  const debouncedAmount = useDebounce(amount, 500);

  const { address, ready, authenticated, login, isConnected } = usePhixWallet();

  const {
    data: balance,
    isLoading: isBalanceLoading,
    isError: isBalanceError,
  } = useWalletBalance(address);

  const { executeTrade, isPending } = useTrade();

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

  const insufficientBalance =
    tradeType === "buy" &&
    availableBalance !== null &&
    Number(amount) > availableBalance;

  const canTrade =
    ready &&
    isConnected &&
    isActive &&
    !isError &&
    tradeType === "buy" &&
    Boolean(validQuote) &&
    !isQuotePending &&
    !isQuoteFetching &&
    !isPending &&
    !isBalanceLoading &&
    !isBalanceError &&
    availableBalance !== null &&
    !insufficientBalance;

  const handleTrade = async () => {
    if (!canTrade) return;

    setTradeError(null);
    setTradeSignature(null);

    try {
      const result = await executeTrade({
        marketPda,
        direction: selectedSide === "yes" ? "usdcToYes" : "usdcToNo",
        amount: Number(amount),
      });

      setTradeSignature(result.signature);

      void refetch();
    } catch (error) {
      setTradeError(
        error instanceof Error ? error.message : "Unable to execute trade",
      );
    }
  };

  const getButtonLabel = () => {
    if (!isActive) return "Trading closed";
    if (!ready) return "Loading wallet...";
    if (!authenticated) return "Connect Wallet";
    if (!isConnected) return "Connecting wallet...";
    if (isPending) return "Processing...";
    if (tradeType === "sell") return "Selling coming soon";
    if (isBalanceLoading) return "Fetching balance...";
    if (isBalanceError || availableBalance === null)
      return "Balance unavailable";
    if (insufficientBalance) return "Insufficient balance";
    if (isQuotePending || isQuoteFetching) return "Calculating...";
    if (!validQuote) return "Invalid quote";

    return `Buy ${selectedSide.toUpperCase()}`;
  };

  const isTradeDisabled =
    !ready || !isActive || isError || isPending || (authenticated && !canTrade);

  const handleAction = () => {
    if (isTradeDisabled) return;

    if (!authenticated) {
      login();
      return;
    }

    void handleTrade();
  };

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

    buttonLabel: getButtonLabel(),
    isTradeDisabled,
    handleAction,
    isPending,
    tradeError,
    tradeSignature,
  };
};
