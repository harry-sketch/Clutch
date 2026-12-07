"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useDebounce } from "./useDebounce";
import { useMarketData } from "./useMarketData";
import { useMarketTokenBalances } from "./useMarketTokenBalances";
import { usePhixWallet } from "./usePhixWallet";
import { useTrade } from "./useTrade";
import { useTradeQuote } from "./useTradeQuote";
import { useWalletBalance } from "./useWalletBalance";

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
		isLoading: isWalletBalanceLoading,
		isError: isWalletBalanceError,
	} = useWalletBalance(address);

	const {
		data: marketTokenBalances,
		isLoading: isTokenBalanceLoading,
		isError: isTokenBalanceError,
	} = useMarketTokenBalances(address, marketPda);

	const { executeTrade, isPending } = useTrade();

	const { data, isError, isLoading, refetch } = useMarketData(marketPda);

	const [now, setNow] = useState(() => Date.now());

	const expiryTime = data?.expiresAt
		? new Date(data.expiresAt).getTime()
		: null;

	useEffect(() => {
		if (
			data?.status !== "active" ||
			expiryTime === null ||
			!Number.isFinite(expiryTime)
		) {
			return;
		}

		setNow(Date.now());

		if (Date.now() >= expiryTime) return;

		const interval = setInterval(() => {
			const currentTime = Date.now();

			setNow(currentTime);

			if (currentTime >= expiryTime) {
				clearInterval(interval);
			}
		}, 1000);

		return () => clearInterval(interval);
	}, [data?.status, expiryTime]);

	const status =
		data?.status === "active" && expiryTime !== null && now >= expiryTime
			? "expired"
			: data?.status;

	const isActive =
		status === "active" && expiryTime !== null && Number.isFinite(expiryTime);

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
		Number.isFinite(Number(amount)) &&
		Number(amount) > 0
			? quote
			: undefined;

	const potentialPayout =
		tradeType === "buy"
			? (validQuote?.estimatedShares ?? null)
			: (validQuote?.estimatedUsdc ?? null);

	const yesBalance = marketTokenBalances?.yesBalance ?? null;

	const noBalance = marketTokenBalances?.noBalance ?? null;

	const availableBalance = !address
		? null
		: tradeType === "buy"
			? (balance?.mockUSDC ?? null)
			: selectedSide === "yes"
				? yesBalance
				: noBalance;

	const isBalanceLoading =
		Boolean(address) &&
		(tradeType === "buy" ? isWalletBalanceLoading : isTokenBalanceLoading);

	const isBalanceError =
		Boolean(address) &&
		(tradeType === "buy" ? isWalletBalanceError : isTokenBalanceError);

	const insufficientBalance =
		availableBalance !== null && Number(amount) > availableBalance;

	const canTrade =
		ready &&
		isConnected &&
		isActive &&
		!isError &&
		Boolean(validQuote) &&
		!isQuotePending &&
		!isQuoteFetching &&
		!isPending &&
		!isBalanceLoading &&
		!isBalanceError &&
		availableBalance !== null &&
		!insufficientBalance;

	const direction =
		tradeType === "buy"
			? selectedSide === "yes"
				? "usdcToYes"
				: "usdcToNo"
			: selectedSide === "yes"
				? "yesToUsdc"
				: "noToUsdc";

	const handleTrade = async () => {
		if (!canTrade || expiryTime === null || Date.now() >= expiryTime) {
			return;
		}

		setTradeError(null);
		setTradeSignature(null);

		try {
			const result = await executeTrade({
				marketPda,
				direction,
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
		if (isBalanceLoading) return "Fetching balance...";

		if (isBalanceError || availableBalance === null) {
			return "Balance unavailable";
		}

		if (insufficientBalance) return "Insufficient balance";
		if (isQuotePending || isQuoteFetching) return "Calculating...";
		if (!validQuote) return "Invalid quote";

		return `${tradeType === "buy" ? "Buy" : "Sell"} ${selectedSide.toUpperCase()}`;
	};

	const isTradeDisabled =
		!ready || !isActive || isError || isPending || (authenticated && !canTrade);

	const handleAction = () => {
		if (isTradeDisabled || expiryTime === null || Date.now() >= expiryTime) {
			return;
		}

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
		yesBalance,
		noBalance,
		isBalanceLoading,
		isBalanceError,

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

		isTokenBalanceLoading,
		isTokenBalanceError,
	};
};
