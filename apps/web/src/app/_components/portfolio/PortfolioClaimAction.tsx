"use client";

import { useClaimWinnings } from "@web/app/_hooks/useClaimWinnings";
import { useMarketTokenBalances } from "@web/app/_hooks/useMarketTokenBalances";
import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { useState } from "react";

interface Props {
	marketId: string;
	marketPda: string;
	outcome: "yes" | "no";
}

const PortfolioClaimAction = ({ marketId, marketPda, outcome }: Props) => {
	const { address, isConnected } = usePhixWallet();
	const { executeClaim, isPending } = useClaimWinnings();

	const [error, setError] = useState<string | null>(null);

	const { data, isLoading, isError } = useMarketTokenBalances(
		address,
		marketPda,
	);

	const winningBalance = outcome === "yes" ? data?.yesBalance : data?.noBalance;

	const canClaim =
		isConnected &&
		!isPending &&
		!isLoading &&
		!isError &&
		(winningBalance ?? 0) > 0;

	const handleClaim = async () => {
		if (!canClaim) return;

		setError(null);

		try {
			await executeClaim(marketId, marketPda);
		} catch (error) {
			setError(
				error instanceof Error ? error.message : "Unable to claim winnings",
			);
		}
	};

	return (
		<div className="border-yes bg-yes/10 mt-5 space-y-4 border-l-4 p-4">
			<div className="flex items-center justify-between">
				<p className="text-muted text-sm">Winning outcome</p>

				<span className="text-yes-ink font-semibold">
					{outcome.toUpperCase()}
				</span>
			</div>

			<div>
				<p className="text-muted text-xs">Claimable winnings</p>

				<p className="font-display text-yes-ink mt-2 text-3xl uppercase">
					{isLoading || isError || winningBalance == null
						? "—"
						: `${winningBalance.toFixed(2)} USDC`}
				</p>
			</div>

			{error && <p className="text-live-ink text-xs">{error}</p>}

			<button
				className="bg-accent text-page disabled:hover:bg-accent min-h-12 w-full cursor-pointer px-4 text-base font-bold tracking-[0.12em] uppercase transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
				disabled={!canClaim}
				onClick={() => void handleClaim()}
				type="button"
			>
				{isPending
					? "Claiming..."
					: isLoading
						? "Fetching balance..."
						: isError || winningBalance == null
							? "Balance unavailable"
							: winningBalance <= 0
								? "No winnings to claim"
								: "Claim Winnings"}
			</button>
		</div>
	);
};

export default PortfolioClaimAction;
