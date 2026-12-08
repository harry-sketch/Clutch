"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { api } from "@web/trpc/react";

const PortfolioFlow = () => {
	const { address, isConnected, ready, authenticated } = usePhixWallet();

	const { data, isError, isLoading } =
		api.portfolio.getPositionsOverview.useQuery(
			{ walletAddress: address ?? "" },
			{ enabled: ready && authenticated && Boolean(address) },
		);

	const active = data?.active ?? 0;
	const awaitingResolution = data?.awaitingResolution ?? 0;
	const claimable = data?.claimable ?? 0;
	const closed = data?.closed ?? 0;

	const total = active + awaitingResolution + claimable + closed;

	const showLoading = !ready || (isConnected && isLoading);

	const positions = [
		{
			label: "Active",
			count: active,
			textColor: "text-yes-ink",
			barColor: "bg-yes",
		},
		{
			label: "Awaiting resolution",
			count: awaitingResolution,
			textColor: "text-accent",
			barColor: "bg-accent",
		},
		{
			label: "Claimable",
			count: claimable,
			textColor: "text-viewers-ink",
			barColor: "bg-viewers",
		},
		{
			label: "Closed",
			count: closed,
			textColor: "text-white",
			barColor: "bg-muted",
		},
	];

	return (
		<section className="bg-surface mt-6 p-4 sm:p-6">
			<h2 className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
				Positions overview
			</h2>

			<div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
				{positions.map((position) => (
					<div key={position.label}>
						<p className="text-muted text-xs">{position.label}</p>

						{showLoading ? (
							<div className="bg-line mt-2 h-8 w-12 animate-pulse" />
						) : (
							<p
								className={`font-display mt-2 text-3xl uppercase tabular-nums ${position.textColor}`}
							>
								{!isConnected || isError || !data ? "—" : position.count}
							</p>
						)}
					</div>
				))}
			</div>

			{showLoading ? (
				<div className="bg-line mt-5 h-2 animate-pulse" />
			) : (
				<div className="bg-line mt-5 flex h-2 gap-1 overflow-hidden">
					{isConnected &&
						!isError &&
						data &&
						total > 0 &&
						positions
							.filter((position) => position.count > 0)
							.map((position) => (
								<div
									className={`transition-all duration-300 ${position.barColor}`}
									key={position.label}
									style={{
										flexGrow: position.count,
										flexBasis: 0,
									}}
								/>
							))}
				</div>
			)}

			{ready && !isConnected && (
				<p className="text-muted mt-3 text-xs">
					Connect your wallet to view positions.
				</p>
			)}

			{isConnected && isError && (
				<p className="text-live-ink mt-3 text-xs">Unable to load positions.</p>
			)}
		</section>
	);
};

export default PortfolioFlow;
