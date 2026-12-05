"use client";

import type { IMarketView } from "@phix/shared";
import { useEffect, useState } from "react";
import { FiBarChart2, FiCheckCircle, FiClock } from "react-icons/fi";
import MarketCard from "./MarketCard";

type TMarketTab = "active" | "expired" | "resolved";

const emptyStates = {
  active: {
    icon: FiBarChart2,
    title: "No active markets",
    description:
      "New predictions for this livestream will appear here when available.",
  },
  resolved: {
    icon: FiCheckCircle,
    title: "No resolved markets",
    description:
      "Completed predictions will appear here once their outcomes are confirmed.",
  },
  expired: {
    icon: FiClock,
    title: "No expired markets",
    description:
      "Markets awaiting resolution will appear here after their deadline.",
  },
};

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

  const EmptyIcon = emptyStates[activeTab].icon;

  useEffect(() => {
    setNow(Date.now());
    const intervalId = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <aside className="flex h-150 min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30 lg:h-auto">
      <div className="shrink-0 border-b border-zinc-800 p-4">
        <h2 className="text-base font-semibold">Prediction Markets</h2>

        <p className="text-xs text-zinc-400">Predict what happens next.</p>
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
        {flteredMarkets.length > 0 ? (
          flteredMarkets.map((market) => (
            <MarketCard key={market.id} market={market} now={now} />
          ))
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
              <EmptyIcon className="size-6 text-emerald-400" />
            </div>

            <h3 className="text-sm font-semibold text-zinc-200">
              {emptyStates[activeTab].title}
            </h3>

            <p className="max-w-60 text-xs leading-relaxed text-zinc-400">
              {emptyStates[activeTab].description}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default PredictionSidebar;
