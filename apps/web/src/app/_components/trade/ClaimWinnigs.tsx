import Link from "next/link";
import { useEffect, useState } from "react";
import { FiAward, FiCheckCircle } from "react-icons/fi";
import { useClaimHistory } from "../../_hooks/useClaimHistory";
import { useClaimWinnings } from "../../_hooks/useClaimWinnings";
import { usePhixWallet } from "../../_hooks/usePhixWallet";

interface Props {
	className?: string;
	marketId: string;
	marketPda: string;
	outcome: "yes" | "no" | "invalid" | null;
	yesBalance: number | null;
	noBalance: number | null;
	isBalanceError: boolean;
	isBalanceLoading: boolean;
}

const ClaimWinnings = ({
	className,
	marketId,
	marketPda,
	noBalance,
	outcome,
	yesBalance,
	isBalanceError,
	isBalanceLoading,
}: Props) => {
	const { isConnected, address, ready, login } = usePhixWallet();

	const { executeClaim, isPending, recoverPendingClaim } = useClaimWinnings();

	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!ready || !isConnected || !address) return;

		void recoverPendingClaim(marketId).catch((error) => {
			setError(
				error instanceof Error
					? error.message
					: "Unable to recover pending claim",
			);
		});
	}, [ready, isConnected, address, marketId, recoverPendingClaim]);

	const {
		data: claimHistory,
		isLoading: isClaimHistoryLoading,
		isError: isClaimHistoryError,
	} = useClaimHistory(address, marketId);

	const winningBalance =
		outcome === "yes" ? yesBalance : outcome === "no" ? noBalance : null;

	const hasWon = winningBalance !== null && winningBalance > 0;

	const canClaim = ready && isConnected && hasWon && !isPending;

	const hasClaimHistory = Boolean(claimHistory?.length);

	const isClaimed = isConnected && hasClaimHistory && winningBalance === 0;

	const totalClaimed =
		claimHistory?.reduce((total, claim) => total + claim.amountClaimed, 0n) ??
		0n;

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

	const getButtonLabel = () => {
		if (!ready) return "Loading wallet...";
		if (isPending) return "Claiming...";
		if (!isConnected) return "Connect Wallet";
		if (isBalanceLoading) return "Fetching balance...";
		if (isBalanceError) return "Balance unavailable";
		if (isClaimed) return "Winnings Claimed";
		if (winningBalance === null) return "Balance unavailable";
		if (!hasWon) return "No winnings to claim";
		if (isClaimed) return "Winnings Claimed";
		if (hasWon) return "Claim Winnings";
		if (isClaimHistoryLoading) return "Checking claim history...";
		if (isClaimHistoryError) return "Claim history unavailable";

		return "Claim Winnings";
	};

	return (
		<aside className={className}>
			<div className="flex flex-col gap-5">
				<div className="flex items-center justify-between">
					<h2 className="font-display text-2xl leading-tight uppercase">
						Market resolved
					</h2>

					<span className="text-page bg-white px-2.5 py-1 text-xs font-bold tracking-[0.14em] uppercase">
						Resolved
					</span>
				</div>

				<div className="flex flex-col items-center gap-3 py-6 text-center">
					<div className="bg-accent text-page flex size-16 items-center justify-center">
						<FiAward size={30} />
					</div>

					<h2 className="font-display text-3xl leading-tight uppercase">
						{isConnected && hasWon ? "You won!" : "Market settled"}
					</h2>

					<p className="text-muted text-sm">
						Winning outcome: {outcome?.toUpperCase() ?? "Unavailable"}
					</p>
				</div>

				<div className="bg-page space-y-3 p-4">
					<div className="flex items-center justify-between">
						<span className="text-muted text-sm">Winning outcome</span>

						<span className="font-display text-xl text-white uppercase">
							{outcome?.toUpperCase() ?? "—"}
						</span>
					</div>

					<div className="flex items-center justify-between">
						<span className="text-muted text-sm">Your winning shares</span>

						<span className="font-semibold tabular-nums">
							{address && winningBalance !== null
								? winningBalance.toFixed(2)
								: "—"}
						</span>
					</div>

					<div className="border-line border-t pt-4">
						<p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
							Claimable winnings
						</p>

						<div className="mt-2 flex items-baseline gap-2">
							<span className="font-display text-accent text-4xl uppercase tabular-nums">
								{address && winningBalance !== null
									? winningBalance.toFixed(2)
									: "—"}
							</span>

							<span className="text-muted text-sm">USDC</span>
						</div>
					</div>
				</div>

				{error && <p className="text-live-ink text-sm">{error}</p>}

				{isClaimed && (
					<div className="border-yes bg-yes/10 border-l-4 p-4">
						<p className="text-yes-ink text-sm font-bold tracking-wider uppercase">
							Successfully claimed
						</p>

						<p className="font-display mt-1 text-2xl text-white uppercase">
							{(Number(totalClaimed) / 1_000_000).toFixed(2)} USDC
						</p>
					</div>
				)}

				<button
					className="bg-accent text-page disabled:hover:bg-accent min-h-14 w-full cursor-pointer px-4 text-lg font-bold tracking-[0.12em] uppercase transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
					disabled={!ready || (isConnected && !canClaim)}
					onClick={() => {
						if (!isConnected) {
							login();
							return;
						}

						void handleClaim();
					}}
					type="button"
				>
					{getButtonLabel()}
				</button>

				<div className="text-muted flex items-center justify-center gap-2 text-sm">
					<FiCheckCircle />
					Settled on Solana
				</div>

				<Link
					className="border-line-strong hover:bg-line hover:border-accent block min-h-11 w-full border py-3 text-center text-sm font-bold tracking-wider text-white uppercase transition"
					href={`/markets/${marketPda}/resolution`}
				>
					View Resolution Details →
				</Link>
			</div>
		</aside>
	);
};

export default ClaimWinnings;
