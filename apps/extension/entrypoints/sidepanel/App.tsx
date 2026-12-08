import "./App.css";
import { useLayoutEffect, useRef } from "react";
import { FiZap } from "react-icons/fi";
import { SiKick, SiTwitch, SiYoutube } from "react-icons/si";
import { getStreamKey } from "@/utils";
import Header from "./components/Header";
import { InsightsCard } from "./components/InsightsCard";
import MarketCard from "./components/MarketCard";
import PhixPageDetected from "./components/PhixPageDetected";
import PredictionMarket from "./components/PredictionMarket";
import StreamCard from "./components/StreamCard";
import { useActiveStream } from "./hooks/useActiveStream";
import { useInsights } from "./hooks/useInsights";
import { useMarkets } from "./hooks/useMarkets";
import { BASE_URL } from "../../types";

function App() {
  const { activeStream, isPhixPage, isLoading, error } = useActiveStream();

  const streamKey = getStreamKey(activeStream);

  const streamKeyRef = useRef(streamKey);

  useLayoutEffect(() => {
    streamKeyRef.current = streamKey;
  }, [streamKey]);

  const { fetchMarkets, activeStreamMarkets, isMarketsLoading, marketsError } =
    useMarkets(activeStream, streamKeyRef);

  const {
    activeStreamInsights,
    errorMessage,
    handleGenerateInsights,
    isGenerating,
    isInsightsLoading,
  } = useInsights(activeStream, streamKeyRef, fetchMarkets);

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-screen flex-col gap-6 bg-zinc-950 p-4 text-zinc-50"
      >
        <Header />

        <div className="animate-pulse space-y-5">
          <div className="h-32 rounded-xl border border-zinc-800 bg-zinc-900" />

          <div className="h-40 rounded-xl border border-zinc-800 bg-zinc-900" />

          <div className="h-10 rounded-lg bg-zinc-800" />

          <div className="h-48 rounded-xl border border-zinc-800 bg-zinc-900" />
        </div>

        <p className="text-center text-xs text-zinc-500">
          Detecting active stream...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col gap-6 bg-zinc-950 p-4 text-zinc-50">
        <Header />

        <section className="flex flex-col items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center">
          <h3 className="text-sm font-semibold text-red-400">
            Unable to detect stream
          </h3>

          <p className="text-xs text-zinc-400">{error}</p>

          <button
            className="cursor-pointer rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium hover:bg-zinc-800"
            onClick={() => window.location.reload()}
            type="button"
          >
            Try Again
          </button>
        </section>
      </main>
    );
  }

  if (isPhixPage) {
    return <PhixPageDetected />;
  }

  return (
    <main className="flex min-h-screen flex-col gap-6 bg-zinc-950 p-4 text-zinc-50">
      <Header />

      {activeStream ? (
        <StreamCard activeStream={activeStream} />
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

      {isInsightsLoading || isGenerating ? (
        <section
          aria-busy="true"
          className="animate-pulse space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
        >
          <div className="h-4 w-28 rounded bg-zinc-800" />

          <div className="space-y-3">
            <div className="h-3 w-full rounded bg-zinc-800" />

            <div className="h-3 w-5/6 rounded bg-zinc-800" />

            <div className="h-3 w-3/4 rounded bg-zinc-800" />
          </div>

          <p className="text-xs text-zinc-500">
            {isGenerating
              ? "Analyzing livestream..."
              : "Loading saved insights..."}
          </p>
        </section>
      ) : activeStreamInsights ? (
        <InsightsCard currentInsights={activeStreamInsights} />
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

      {activeStream && (
        <button
          className="w-full cursor-pointer rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isGenerating || isInsightsLoading}
          onClick={handleGenerateInsights}
          type="button"
        >
          {isGenerating ? "Generating Insights..." : "Generate Insights"}
        </button>
      )}

      {errorMessage && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
          {errorMessage}
        </p>
      )}

      {isMarketsLoading || isGenerating ? (
        <section
          aria-busy="true"
          className="animate-pulse space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
        >
          <div className="h-4 w-32 rounded bg-zinc-800" />

          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-zinc-800" />

            <div className="h-3 w-3/4 rounded bg-zinc-800" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="h-16 rounded-lg bg-zinc-800" />

            <div className="h-16 rounded-lg bg-zinc-800" />
          </div>

          <div className="h-9 rounded-lg bg-zinc-800" />

          <p className="text-xs text-zinc-500">
            {isGenerating
              ? "Generating predictions..."
              : "Loading predictions..."}
          </p>
        </section>
      ) : marketsError ? (
        <section className="space-y-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-sm font-medium text-red-400">
            Unable to load predictions
          </p>

          <p className="text-xs text-zinc-400">{marketsError}</p>

          <button
            className="w-full cursor-pointer rounded-lg border border-zinc-700 py-2 text-xs transition hover:bg-zinc-800"
            onClick={() => {
              if (activeStream) {
                void fetchMarkets({
                  platform: activeStream.platform,
                  identifier: activeStream.identifier,
                });
              }
            }}
            type="button"
          >
            Try Again
          </button>
        </section>
      ) : activeStreamMarkets.length > 0 ? (
        <>
          <MarketCard marketData={activeStreamMarkets.slice(0, 1)} />

          {activeStream && (
            <a
              className="flex w-full items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 py-2.5 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
              href={`${BASE_URL}/streams/${activeStream.platform}/${activeStream.identifier}`}
              rel="noopener noreferrer"
              target="_blank"
            >
              More Predictions
            </a>
          )}
        </>
      ) : (
        <PredictionMarket
          state={
            errorMessage ? "failed" : activeStreamInsights ? "empty" : "idle"
          }
        />
      )}

      <footer className="mt-auto border-t border-zinc-800 pt-4 text-center">
        <p className="text-[10px] tracking-widest text-zinc-200">
          CLUTCH · SIMULATION MODE
        </p>
      </footer>
    </main>
  );
}

export default App;
