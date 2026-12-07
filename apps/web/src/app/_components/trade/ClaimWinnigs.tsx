import { useState } from "react";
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

  const { executeClaim, isPending } = useClaimWinnings();

  const [error, setError] = useState<string | null>(null);

  const [claimReceipt, setClaimReceipt] = useState<{
    signature: string;
    walletAddress: string;
    marketId: string;
  } | null>(null);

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
          <h2 className="text-lg font-semibold">Market resolved</h2>

          <span className="rounded-lg bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            Resolved
          </span>
        </div>

        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
            <FiAward size={30} />
          </div>

          <h2 className="text-2xl font-semibold">
            {isConnected && hasWon ? "You won!" : "Market settled"}
          </h2>

          <p className="text-sm text-zinc-400">
            Winning outcome: {outcome?.toUpperCase() ?? "Unavailable"}
          </p>
        </div>

        <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Winning outcome</span>

            <span className="font-semibold text-emerald-400">
              {outcome?.toUpperCase() ?? "—"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-400">Your winning shares</span>

            <span className="font-medium">
              {address && winningBalance !== null
                ? winningBalance.toFixed(2)
                : "—"}
            </span>
          </div>

          <div className="border-t border-zinc-800 pt-4">
            <p className="text-sm text-zinc-400">Claimable winnings</p>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-semibold text-emerald-400">
                {address && winningBalance !== null
                  ? winningBalance.toFixed(2)
                  : "—"}
              </span>

              <span className="text-sm text-zinc-400">USDC</span>
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {isClaimed && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
            <p className="text-sm text-emerald-400">Successfully claimed</p>

            <p className="mt-1 text-xl font-semibold text-emerald-400">
              {(Number(totalClaimed) / 1_000_000).toFixed(2)} USDC
            </p>
          </div>
        )}

        <button
          className="w-full cursor-pointer rounded-xl bg-emerald-600 py-3 font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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

        <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
          <FiCheckCircle />
          Settled on Solana
        </div>
      </div>
    </aside>
  );
};

export default ClaimWinnings;
