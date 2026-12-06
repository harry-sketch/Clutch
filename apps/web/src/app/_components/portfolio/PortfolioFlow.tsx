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
  const closed = data?.closed ?? 0;

  const total = active + awaitingResolution + closed;

  const showLoading = !ready || (isConnected && isLoading);

  const positions = [
    {
      label: "Active",
      count: active,
      textColor: "text-emerald-400",
      barColor: "bg-emerald-400",
    },
    {
      label: "Awaiting resolution",
      count: awaitingResolution,
      textColor: "text-amber-400",
      barColor: "bg-amber-400",
    },
    {
      label: "Closed",
      count: closed,
      textColor: "text-white",
      barColor: "bg-zinc-600",
    },
  ];

  return (
    <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <h2 className="text-sm font-medium text-zinc-300">Positions overview</h2>

      <div className="mt-5 grid grid-cols-3 gap-4">
        {positions.map((position) => (
          <div key={position.label}>
            <p className="text-xs text-zinc-500">{position.label}</p>

            {showLoading ? (
              <div className="mt-2 h-8 w-12 animate-pulse rounded-md bg-zinc-800" />
            ) : (
              <p
                className={`mt-2 text-2xl font-semibold tabular-nums ${position.textColor}`}
              >
                {!isConnected || isError || !data ? "—" : position.count}
              </p>
            )}
          </div>
        ))}
      </div>

      {showLoading ? (
        <div className="mt-5 h-2 animate-pulse rounded-full bg-zinc-800" />
      ) : (
        <div className="mt-5 flex h-2 gap-1 overflow-hidden rounded-full bg-zinc-800">
          {isConnected &&
            !isError &&
            data &&
            total > 0 &&
            positions
              .filter((position) => position.count > 0)
              .map((position) => (
                <div
                  className={`rounded-full transition-all duration-300 ${position.barColor}`}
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
        <p className="mt-3 text-xs text-zinc-500">
          Connect your wallet to view positions.
        </p>
      )}

      {isConnected && isError && (
        <p className="mt-3 text-xs text-red-400">Unable to load positions.</p>
      )}
    </section>
  );
};

export default PortfolioFlow;
