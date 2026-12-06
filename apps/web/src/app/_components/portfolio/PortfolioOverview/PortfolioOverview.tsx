"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { useWalletBalance } from "@web/app/_hooks/useWalletBalance";
import PortfolioPnL from "./PortfolioPnL";
import PortfolioSummary from "./PortfolioSummary";

const PortfolioOverview = () => {
	const { address, isConnected, ready } = usePhixWallet();

	const {
		data: balance,
		isLoading: isBalanceLoading,
		isError: isBalanceError,
	} = useWalletBalance(address);

	return (
		<div className="grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
			<PortfolioPnL />
			<PortfolioSummary
				balance={balance?.mockUSDC ?? null}
				isBalanceError={isBalanceError}
				isBalanceLoading={isBalanceLoading}
				isConnected={isConnected}
				isWalletReady={ready}
			/>
		</div>
	);
};

export default PortfolioOverview;
