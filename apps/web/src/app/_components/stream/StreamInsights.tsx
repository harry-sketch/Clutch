"use client";

import { FiAlertCircle, FiZap } from "react-icons/fi";
import { useStreamInsights } from "../../_hooks/useStreamInsights";

interface Props {
  streamId: string;
}

const sentimentStyles = {
  positive: {
    label: "Positive",
    color: "text-emerald-400",
    dot: "bg-emerald-400",
  },
  negative: {
    label: "Negative",
    color: "text-red-400",
    dot: "bg-red-400",
  },
  neutral: {
    label: "Neutral",
    color: "text-yellow-400",
    dot: "bg-yellow-400",
  },
};

const StreamInsights = ({ streamId }: Props) => {
  const { data, isError, isLoading, refetch, isFetching } =
    useStreamInsights(streamId);

  const analysis = data?.analysis;

  const sentiment = analysis ? sentimentStyles[analysis.sentiment] : null;

  return (
    <section className="flex shrink-0 flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiZap className="text-emerald-400" size={18} />

          <h2 className="text-sm font-semibold">AI Stream Insights</h2>
        </div>
      </div>

      {isLoading ? (
        <div className="grid animate-pulse gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="flex flex-col gap-4 rounded-lg border border-zinc-800 bg-zinc-950/50 p-5">
            <div className="h-4 w-32 rounded bg-zinc-800" />
            <div className="h-8 w-28 rounded bg-zinc-800" />
            <div className="h-3 w-full rounded bg-zinc-800" />
          </div>

          <div className="flex flex-col justify-center gap-3">
            <div className="h-4 w-28 rounded bg-zinc-800" />
            <div className="h-3 w-full rounded bg-zinc-800" />
            <div className="h-3 w-3/4 rounded bg-zinc-800" />

            <div className="flex gap-2">
              {[1, 2, 3].map((item) => (
                <div className="h-6 w-16 rounded-md bg-zinc-800" key={item} />
              ))}
            </div>
          </div>
        </div>
      ) : isError && !analysis ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/50 py-8 text-center">
          <FiAlertCircle className="text-red-400" size={24} />

          <p className="text-sm text-zinc-400">
            Unable to load stream insights.
          </p>

          <button
            className="rounded-md border border-zinc-700 px-4 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 disabled:opacity-50"
            disabled={isFetching}
            onClick={() => void refetch()}
            type="button"
          >
            {isFetching ? "Retrying..." : "Try again"}
          </button>
        </div>
      ) : !analysis ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-800 py-8 text-center">
          <FiZap className="text-zinc-600" size={24} />

          <p className="text-sm font-medium text-zinc-300">
            No insights available yet
          </p>

          <p className="text-xs text-zinc-500">
            AI-generated insights will appear here when available.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
          <div className="flex flex-col justify-center gap-4 rounded-lg border border-zinc-800 bg-zinc-950/50 p-5">
            <span className="text-sm text-zinc-400">Audience Sentiment</span>

            <div className="flex items-center gap-3">
              <span
                className={`h-3 w-3 shrink-0 rounded-full ${
                  sentiment?.dot ?? "bg-zinc-500"
                }`}
              />

              <span
                className={`text-3xl font-semibold ${
                  sentiment?.color ?? "text-zinc-400"
                }`}
              >
                {sentiment?.label ?? "Unknown"}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-zinc-500">
              Based on AI analysis of audience conversations.
            </p>
          </div>

          <div className="flex min-w-0 flex-col justify-center gap-3">
            <h3 className="text-sm font-medium">Stream Summary</h3>

            <p className="text-xs leading-relaxed wrap-break-word text-zinc-400 sm:text-sm">
              {analysis.summary || "No summary available."}
            </p>

            {analysis.trendingTopics.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-zinc-500">
                  Trending Topics
                </span>

                <div className="flex flex-wrap gap-2">
                  {analysis.trendingTopics.map((topic) => (
                    <span
                      className="rounded-md border border-zinc-800 bg-zinc-800/50 px-2.5 py-1 text-xs text-zinc-400"
                      key={`${topic}`}
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default StreamInsights;
