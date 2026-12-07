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
      return <div className="h-9 w-32 animate-pulse rounded-md bg-zinc-800" />;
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
      return <div className="h-9 w-32 animate-pulse rounded-md bg-zinc-800" />;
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
      return <div className="h-9 w-32 animate-pulse rounded-md bg-zinc-800" />;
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
          className="flex flex-col justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-6"
          key={item.label}
        >
          <p className="text-sm text-zinc-200">{item.label}</p>

          <h3 className="mt-3 text-3xl font-semibold tracking-tight text-emerald-400">
            {item.value}
          </h3>

          <p className="mt-2 text-xs text-zinc-400">{item.description}</p>
        </section>
      ))}

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <p className="text-sm text-zinc-400">Total claimed</p>

        {!isWalletReady || (isConnected && isClaimedLoading) ? (
          <div className="mt-3 h-8 w-28 animate-pulse rounded-md bg-zinc-800" />
        ) : (
          <p className="mt-2 text-2xl font-semibold text-emerald-400">
            {!isConnected || isClaimedError || totalClaimed === null
              ? "—"
              : `${totalClaimed.toFixed(2)} USDC`}
          </p>
        )}

        <p className="mt-2 text-xs text-zinc-500">
          Successfully claimed winnings
        </p>
      </div>
    </div>
  );
};

export default PortfolioSummary;
