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
		<div className="mt-5 space-y-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
			<div className="flex items-center justify-between">
				<p className="text-sm text-zinc-400">Winning outcome</p>

				<span className="font-semibold text-emerald-400">
					{outcome.toUpperCase()}
				</span>
			</div>

			<div>
				<p className="text-xs text-zinc-400">Claimable winnings</p>

				<p className="mt-2 text-2xl font-semibold text-emerald-400">
					{isLoading || isError || winningBalance == null
						? "—"
						: `${winningBalance.toFixed(2)} USDC`}
				</p>
			</div>

			{error && <p className="text-xs text-red-400">{error}</p>}

			<button
				className="w-full cursor-pointer rounded-lg bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
