interface Props {
	balance: number | null;
	isBalanceLoading: boolean;
	isBalanceError: boolean;
	isConnected: boolean;
	isWalletReady: boolean;
	totalInvested: number | null;
	isInvestedLoading: boolean;
	isInvestedError: boolean;
	isUnsettledLoading: boolean;
	isUnsettledError: boolean;
	unsettledData: number | null;
	totalClaimed: number | null;
	isClaimedLoading: boolean;
	isClaimedError: boolean;
}

const PortfolioSummary = ({
	balance,
	isBalanceError,
	isConnected,
	isWalletReady,
	isBalanceLoading,
	isInvestedError,
	isInvestedLoading,
	totalInvested,
	isUnsettledLoading,
	isUnsettledError,
	unsettledData,
	isClaimedError,
	isClaimedLoading,
	totalClaimed,
}: Props) => {
	const getBalanceDisplay = () => {
		if (!isWalletReady || isBalanceLoading) {
			return <div className="bg-line h-9 w-32 animate-pulse" />;
		}

		if (!isConnected) {
			return "—";
		}

		if (isBalanceError || balance === null) {
			return "Unavailable";
		}

		return `$${balance.toFixed(2)}`;
	};

	const getTotalInvested = () => {
		if (!isWalletReady || isInvestedLoading) {
			return <div className="bg-line h-9 w-32 animate-pulse" />;
		}

		if (!isConnected) {
			return "—";
		}

		if (isInvestedError || totalInvested === null) {
			return "Unavailable";
		}

		return `$${totalInvested.toFixed(2)}`;
	};

	const getUnsettledInvestment = () => {
		if (!isWalletReady || isUnsettledLoading) {
			return <div className="bg-line h-9 w-32 animate-pulse" />;
		}

		if (!isConnected) {
			return "—";
		}

		if (isUnsettledError || unsettledData === null) {
			return "Unavailable";
		}

		return `$${unsettledData.toFixed(2)}`;
	};

	return (
		<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
			{[
				{
					label: "Available balance",
					value: getBalanceDisplay(),
					description:
						isWalletReady && !isConnected
							? "Connect your wallet to view balance"
							: "Mock USDC in your wallet",
				},
				{
					label: "Total invested",
					value: getTotalInvested(),
					description: "Across all BUY transactions",
				},
				{
					label: "Unsettled investment",
					value: getUnsettledInvestment(),
					description: "Awaiting market resolution",
				},
			].map((item) => (
				<section
					className="bg-surface border-accent flex flex-col justify-center border-t-4 p-6"
					key={item.label}
				>
					<p className="text-sm text-white">{item.label}</p>

					<h3 className="font-display text-yes-ink mt-3 text-4xl uppercase">
						{item.value}
					</h3>

					<p className="text-muted mt-2 text-xs">{item.description}</p>
				</section>
			))}

			<div className="bg-surface p-4">
				<p className="text-muted text-sm">Total claimed</p>

				{!isWalletReady || (isConnected && isClaimedLoading) ? (
					<div className="bg-line mt-3 h-8 w-28 animate-pulse" />
				) : (
					<p className="font-display text-yes-ink mt-2 text-3xl uppercase">
						{!isConnected || isClaimedError || totalClaimed === null
							? "—"
							: `${totalClaimed.toFixed(2)} USDC`}
					</p>
				)}

				<p className="text-muted mt-2 text-xs">Successfully claimed winnings</p>
			</div>
		</div>
	);
};

export default PortfolioSummary;
