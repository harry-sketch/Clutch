import type { IInsights } from "@phix/shared";

interface Props {
  currentInsights: IInsights | null;
}

const LABEL = "text-sm font-bold tracking-[0.14em] text-muted uppercase";

export const InsightsCard: React.FC<Props> = ({ currentInsights }) => {
  return (
    <section className="border-viewers bg-surface flex flex-col gap-4 border-t-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className={LABEL}>Audience Sentiment</span>

        <span className="bg-viewers px-2 py-1 text-xs font-bold tracking-wider text-white uppercase">
          {currentInsights?.analysis.sentiment}
        </span>
      </div>

      <div className="border-line flex flex-col gap-2 border-t pt-3">
        <span className={LABEL}>Trending Topics</span>

        <div className="flex flex-wrap gap-2">
          {currentInsights?.analysis.trendingTopics.slice(0, 2).map((topic) => (
            <span
              className="border-line-strong bg-surface-2 border px-2 py-1 text-sm font-semibold text-white"
              key={topic}
            >
              {topic}
            </span>
          ))}
        </div>
      </div>

      <div className="border-line flex flex-col gap-2 border-t pt-3">
        <span className={LABEL}>Detected Events</span>

        {currentInsights?.analysis.detectedEvents.map((event) => (
          <p
            className="border-accent bg-accent/10 border-l-4 px-3 py-1.5 text-sm text-white"
            key={event}
          >
            {event}
          </p>
        ))}
      </div>
      <div className="border-line flex flex-col gap-2 border-t pt-3">
        <span className={LABEL}>Summary</span>

        <p className="text-soft text-sm leading-relaxed">
          {currentInsights?.analysis.summary}
        </p>
      </div>
    </section>
  );
};
