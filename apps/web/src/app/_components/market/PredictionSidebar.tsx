"use client";

import type { IMarketView } from "@phix/shared";
import { useEffect, useState } from "react";
import MarketCard from "./MarketCard";

type TMarketTab = "active" | "expired" | "resolved";

interface Props {
  marketView: IMarketView[];
}

const PredictionSidebar: React.FC<Props> = ({ marketView }) => {
  const [activeTab, setActiveTab] = useState<TMarketTab>("active");
  const [now, setNow] = useState<number | null>(null);

  const activeMarkets = marketView.filter(
    ({ expiresAt, status }) =>
      status === "active" && (now === null || expiresAt.getTime() > now),
  );

  const resolvedMarkets = marketView.filter(
    ({ status }) => status === "resolved",
  );

  const expiredMarkets = marketView.filter(
    ({ expiresAt, status }) =>
      status !== "resolved" &&
      (status === "expired" || (now !== null && expiresAt.getTime() <= now)),
  );
  const allMarkets = {
    active: activeMarkets,
    expired: expiredMarkets,
    resolved: resolvedMarkets,
  };

  const flteredMarkets = allMarkets[activeTab];

  useEffect(() => {
    setNow(Date.now());
    const intervalId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <aside className="flex h-150 min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30 lg:h-auto">
      <div className="shrink-0 border-b border-zinc-800 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Prediction Markets</h2>

          <span className="flex shrink-0 items-center gap-1.5 text-xs text-emerald-400">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live
          </span>
        </div>

        <p className="mt-1 text-xs text-zinc-500">Predict what happens next.</p>
      </div>

      <div className="flex shrink-0 gap-6 border-b border-zinc-800 px-4 pt-3">
        {[
          { title: "Active", length: activeMarkets.length },
          { title: "Resolved", length: resolvedMarkets.length },
          { title: "Expired", length: expiredMarkets.length },
        ].map(({ length, title }) => (
          <button
            className={`${title.toLowerCase() === activeTab ? "border-emerald-400 text-emerald-400" : "border-transparent text-zinc-500 hover:text-zinc-200"} cursor-pointer border-b-2 pb-3 text-sm font-medium transition`}
            key={title}
            onClick={() => setActiveTab(title.toLowerCase() as TMarketTab)}
            type="button"
          >
            {title} ({length})
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 scrollbar-thin [scrollbar-color:#3f3f46_transparent] flex-col gap-3 overflow-y-auto overscroll-contain p-3">
        {flteredMarkets.map((market) => (
          <MarketCard key={market.id} market={market} now={now} />
        ))}
      </div>
    </aside>
  );
};

export default PredictionSidebar;
