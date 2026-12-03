import type { IInsights, IStreamContext } from "@phix/shared";
import { useEffect, useRef, useState } from "react";
import { FiBarChart2, FiEye, FiUser, FiZap } from "react-icons/fi";
import { SiKick, SiTwitch, SiYoutube } from "react-icons/si";
import { GENERATE_INSIGHTS, GET_STREAM_CONTEXT } from "@/types";
import "./App.css";

type TInsightsResponse = IInsights | { error: string } | undefined;

function App() {
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const [streamContext, setStreamContext] = useState<IStreamContext | null>(
    null,
  );
  const [insights, setInsights] = useState<IInsights | null>(null);

  const streamKey = streamContext
    ? `${streamContext.platform}:${streamContext.identifier}`
    : null;

  const prevStreamKey = useRef(streamKey);

  useEffect(() => {
    if (prevStreamKey.current !== streamKey) {
      setInsights(null);
      prevStreamKey.current = streamKey;
    }
  }, [streamKey]);

  useEffect(() => {
    const fetchContext = async () => {
      try {
        const context: IStreamContext | null =
          await browser.runtime.sendMessage({
            type: GET_STREAM_CONTEXT,
          });

        setStreamContext(context);
      } catch (error) {
        console.error(error);
        setStreamContext(null);
      }
    };

    void fetchContext();
  }, []);

  useEffect(() => {
    const handleMsg = (message: {
      type: string;
      payload: IStreamContext | null;
    }) => {
      if (message.type === GET_STREAM_CONTEXT) {
        setStreamContext(message.payload);
      }
    };

    browser.runtime.onMessage.addListener(handleMsg);

    return () => {
      browser.runtime.onMessage.removeListener(handleMsg);
    };
  }, []);

  const handleGenerateInsights = async () => {
    setIsGenerating(true);
    try {
      const resp: TInsightsResponse = await browser.runtime.sendMessage({
        type: GENERATE_INSIGHTS,
      });

      if (!resp || "error" in resp) return;

      console.log({
        streamContext,
        analysis: resp.analysis,
        markets: resp.markets,
      });

      setInsights(resp);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col gap-6 bg-zinc-950 p-4 text-zinc-50">
      <header className="flex flex-col gap-2 border-b border-zinc-800 pb-5">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black tracking-tight text-emerald-400">
            phix
          </h1>
        </div>

        <p className="text-[10px] font-medium tracking-[0.2em] text-zinc-200">
          PREDICT THE NEXT MOMENT.
        </p>
      </header>

      {streamContext ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-wider text-zinc-100">
              CURRENT STREAM
            </h2>

            {streamContext.isLive && (
              <div className="flex items-center gap-2 rounded-lg bg-green-600 px-2 py-1">
                <span className="size-1.5 rounded-full bg-zinc-100" />

                <span className="text-[10px] font-semibold text-zinc-100">
                  LIVE
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {streamContext.platform === "youtube" && (
                  <SiYoutube color="#FF0000" size={40} />
                )}

                {streamContext.platform === "kick" && (
                  <SiKick color="#53FC18" size={40} />
                )}

                {streamContext.platform === "twitch" && (
                  <SiTwitch color="#9146FF" size={40} />
                )}

                <span className="text-sm font-medium text-zinc-100 capitalize">
                  {streamContext.platform}
                </span>
              </div>

              <a
                className="border-b border-zinc-300 text-xs text-zinc-300 hover:text-emerald-400"
                href={streamContext.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open stream ↗
              </a>
            </div>

            <h3 className="text-lg leading-snug font-semibold">
              {streamContext.title ?? "Title unavailable"}
            </h3>

            <div className="flex flex-col gap-4 border-t border-zinc-800 pt-4">
              {streamContext.channelName && (
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">
                    <FiUser className="size-5 text-emerald-400" />
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-zinc-200">Channel</span>

                    <span className="text-base font-semibold text-zinc-100">
                      {streamContext.channelName}
                    </span>
                  </div>
                </div>
              )}

              {streamContext.viewerCount != null && (
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">
                    <FiEye className="size-5 text-emerald-400" />
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-zinc-200">Watching now</span>

                    <span className="text-base font-semibold text-emerald-400 tabular-nums">
                      {streamContext.viewerCount.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-800 p-6 text-center">
          <h3 className="text-sm font-semibold text-zinc-200">
            No stream detected
          </h3>

          <p className="text-xs leading-relaxed text-zinc-200">
            Open YouTube, Twitch or Kick to get started.
          </p>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <SiYoutube color="#FF0000" size={28} />
            <SiTwitch color="#9146FF" size={28} />
            <SiKick color="#53FC18" size={28} />
          </div>
        </section>
      )}
      {insights ? (
        <section className="flex flex-col gap-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-200">Audience Sentiment</span>

            <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-xs font-medium text-emerald-400">
              {insights?.analysis.sentiment ?? "Not analysed"}
            </span>
          </div>

          <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
            <span className="text-sm text-zinc-400">Trending Topics</span>

            <div className="flex flex-wrap gap-2">
              {(insights?.analysis.trendingTopics ?? []).map((topic) => (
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
            <span className="text-sm text-zinc-400">Detected Events</span>

            {(insights?.analysis.detectedEvents ?? []).map((event) => (
              <p className="text-xs text-zinc-200" key={event}>
                ⚡ {event}
              </p>
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
            <span className="text-sm text-zinc-400">Summary</span>

            <p className="text-xs leading-relaxed text-zinc-300">
              {insights?.analysis.summary ?? "No insights generated yet."}
            </p>
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="flex items-center gap-2">
            <FiZap className="size-4 text-emerald-400" />
            <h2 className="text-sm font-semibold">AI Insights</h2>
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            Discover audience sentiment, trending conversations and important
            events from your livestream.
          </p>
        </section>
      )}

      {streamContext && (
        <button
          className="w-full cursor-pointer rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isGenerating}
          onClick={handleGenerateInsights}
          type="button"
        >
          {isGenerating ? "Generating Insights..." : "Generate Insights"}
        </button>
      )}

      {insights ? (
        <section className="flex flex-col gap-4 rounded-xl border border-zinc-800 p-4">
          <h2 className="font-semibold">Prediction Markets</h2>

          {insights.markets.length === 0 && (
            <div className="rounded-lg border border-dashed border-zinc-800 p-4 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No predictions available yet
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Generate insights again as more livestream context becomes
                available.
              </p>
            </div>
          )}

          {(insights?.markets ?? []).map(
            ({ question, resolutionCriteria, resolutionSource }) => (
              <div
                className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
                key={question}
              >
                <span className="text-[10px] font-medium text-emerald-400">
                  ✨ AI Generated
                </span>

                <h3 className="text-sm font-medium">{question}</h3>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    className="cursor-pointer rounded-lg bg-green-500/10 py-2 text-sm font-medium text-green-400 hover:bg-green-500/20"
                    type="button"
                  >
                    YES
                  </button>

                  <button
                    className="cursor-pointer rounded-lg bg-red-500/10 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20"
                    type="button"
                  >
                    NO
                  </button>
                </div>

                <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
                  <span className="text-[10px] text-zinc-500">
                    Resolution source
                  </span>

                  <span className="text-xs text-zinc-300">
                    {resolutionSource}
                  </span>
                </div>

                <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
                  <span className="text-[10px] text-zinc-500">
                    Resolution Criteria
                  </span>

                  <p className="text-xs leading-relaxed text-zinc-300">
                    {resolutionCriteria}
                  </p>
                </div>
              </div>
            ),
          )}
        </section>
      ) : (
        <section className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 p-4">
          <div className="flex items-center gap-2">
            <FiBarChart2 className="size-4 text-emerald-400" />
            <h2 className="text-sm font-semibold">Prediction Markets</h2>
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            Generate insights to discover AI-powered prediction markets based on
            your livestream.
          </p>
        </section>
      )}

      <footer className="mt-auto border-t border-zinc-800 pt-4 text-center">
        <p className="text-[10px] tracking-widest text-zinc-200">
          PHIX · SIMULATION MODE
        </p>
      </footer>
    </main>
  );
}

export default App;
