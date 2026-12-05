import type { IInsights } from "@phix/shared";

interface Props {
  currentInsights: IInsights | null;
}

export const InsightsCard: React.FC<Props> = ({ currentInsights }) => {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-200">Audience Sentiment</span>

        <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-xs font-medium text-emerald-400">
          {currentInsights?.analysis.sentiment}
        </span>
      </div>

      <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
        <span className="text-sm text-zinc-200">Trending Topics</span>

        <div className="flex flex-wrap gap-2">
          {currentInsights?.analysis.trendingTopics.slice(0, 2).map((topic) => (
            <span
              className="rounded-md bg-emerald-400/10 px-2 py-1 text-xs text-emerald-400"
              key={topic}
            >
              {topic}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
        <span className="text-sm text-zinc-200">Detected Events</span>

        {currentInsights?.analysis.detectedEvents.map((event) => (
          <p className="text-xs text-zinc-200" key={event}>
            ⚡ {event}
          </p>
        ))}
      </div>
      <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
        <span className="text-sm text-zinc-400">Summary</span>

        <p className="text-xs leading-relaxed text-zinc-300">
          {currentInsights?.analysis.summary}
        </p>
      </div>

      {currentInsights?.markets.length === 0 && (
        <p className="border-t border-zinc-800 pt-3 text-xs text-zinc-400">
          No new prediction markets this round. Try again as more livestream
          context becomes available.
        </p>
      )}
    </section>
  );
};
