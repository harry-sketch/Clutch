"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { useWalletBalance } from "@web/app/_hooks/useWalletBalance";
import { api } from "@web/trpc/react";
import PortfolioPnL from "./PortfolioPnL";
import PortfolioSummary from "./PortfolioSummary";

const PortfolioOverview = () => {
	const { address, isConnected, ready, authenticated } = usePhixWallet();

	const {
		data: balance,
		isLoading: isBalanceLoading,
		isError: isBalanceError,
	} = useWalletBalance(address);

	const {
		data: investedData,
		isLoading: isInvestedLoading,
		isError: isInvestedError,
	} = api.portfolio.getTotalInvested.useQuery(
		{ walletAddress: address ?? "" },
		{ enabled: ready && authenticated && Boolean(address) },
	);

	const {
		data: unsettledData,
		isLoading: isUnsettledLoading,
		isError: isUnsettledError,
	} = api.portfolio.getUnsettledInvestment.useQuery(
		{ walletAddress: address ?? "" },
		{ enabled: ready && authenticated && Boolean(address) },
	);

	const {
		data: pnlData,
		isLoading: isPnLLoading,
		isError: isPnLError,
	} = api.portfolio.getRealizedPnL.useQuery(
		{ walletAddress: address ?? "" },
		{ enabled: ready && authenticated && Boolean(address) },
	);

	const {
		data: unrealizedPnlData,
		isLoading: isUnrealizedPnLLoading,
		isError: isUnrealizedPnLError,
	} = api.portfolio.getUnrealizedPnL.useQuery(
		{ walletAddress: address ?? "" },
		{ enabled: ready && authenticated && Boolean(address) },
	);

	return (
		<div className="grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
			<PortfolioPnL
				chartData={pnlData?.chartData ?? []}
				isConnected={isConnected}
				isError={isPnLError}
				isLoading={!ready || (isConnected && isPnLLoading)}
				isUnrealizedPnLError={isUnrealizedPnLError}
				isUnrealizedPnLLoading={isUnrealizedPnLLoading}
				unrealizedPnlData={unrealizedPnlData?.unrealizedPnL ?? null}
			/>
			<PortfolioSummary
				balance={balance?.mockUSDC ?? null}
				isBalanceError={isBalanceError}
				isBalanceLoading={isBalanceLoading}
				isClaimedError={isPnLError}
				isClaimedLoading={isPnLLoading}
				isConnected={isConnected}
				isInvestedError={isInvestedError}
				isInvestedLoading={isInvestedLoading}
				isUnsettledError={isUnsettledError}
				isUnsettledLoading={isUnsettledLoading}
				isWalletReady={ready}
				totalClaimed={pnlData?.totalClaimed ?? null}
				totalInvested={investedData?.totalInvested ?? null}
				unsettledData={unsettledData?.unsettledInvestment ?? null}
			/>
		</div>
	);
};

export default PortfolioOverview;
