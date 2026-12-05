import MarketCard from "./MarketCard";

const markets = [
  {
    id: "1",
    question: "Will the streamer enter a military base?",
    probability: 64,
    remaining: "8m 24s",
    volume: 120,
  },
  {
    id: "2",
    question: "Will the streamer steal a helicopter?",
    probability: 32,
    remaining: "12m 10s",
    volume: 85,
  },
  {
    id: "3",
    question: "Will the streamer complete the next mission?",
    probability: 78,
    remaining: "5m 42s",
    volume: 240,
  },
  {
    id: "4",
    question: "Will the streamer escape the police?",
    probability: 56,
    remaining: "15m 10s",
    volume: 180,
  },
  {
    id: "5",
    question: "Will the streamer reach 10 kills?",
    probability: 42,
    remaining: "18m 30s",
    volume: 95,
  },
];

const PredictionSidebar = () => {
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
        <button
          className="cursor-pointer border-b-2 border-emerald-400 pb-3 text-sm font-medium text-emerald-400"
          type="button"
        >
          Active ({markets.length})
        </button>

        <button
          className="cursor-pointer pb-3 text-sm text-zinc-500 transition hover:text-zinc-200"
          type="button"
        >
          Resolved
        </button>
      </div>

      <div className="flex min-h-0 flex-1 scrollbar-thin [scrollbar-color:#3f3f46_transparent] flex-col gap-3 overflow-y-auto overscroll-contain p-3">
        {markets.map((market) => (
          <MarketCard key={market.id} market={market} />
        ))}
      </div>
    </aside>
  );
};

export default PredictionSidebar;
