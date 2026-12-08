import "./App.css";
import { useLayoutEffect, useRef } from "react";
import { FiZap } from "react-icons/fi";
import { SiKick, SiTwitch, SiYoutube } from "react-icons/si";
import { getStreamKey } from "@/utils";
import { BASE_URL } from "../../types";
import Header from "./components/Header";
import { InsightsCard } from "./components/InsightsCard";
import MarketCard from "./components/MarketCard";
import PhixPageDetected from "./components/PhixPageDetected";
import PredictionMarket from "./components/PredictionMarket";
import StreamCard from "./components/StreamCard";
import { useActiveStream } from "./hooks/useActiveStream";
import { useInsights } from "./hooks/useInsights";
import { useMarkets } from "./hooks/useMarkets";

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
        className="bg-page flex min-h-screen flex-col gap-6 p-4 text-white"
      >
        <Header />

        <div className="animate-pulse space-y-5">
          <div className="bg-surface h-32" />

          <div className="bg-surface h-40" />

          <div className="bg-surface-2 h-11" />

          <div className="bg-surface h-48" />
        </div>

        <p className="text-muted text-center text-sm font-bold tracking-[0.14em] uppercase">
          Detecting active stream...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="bg-page flex min-h-screen flex-col gap-6 p-4 text-white">
        <Header />

        <section className="border-live bg-live/10 flex flex-col items-center gap-3 border-l-4 p-6 text-center">
          <h3 className="text-live-ink text-sm font-bold tracking-[0.14em] uppercase">
            Unable to detect stream
          </h3>

          <p className="text-soft text-sm">{error}</p>

          <button
            className="border-line-strong hover:border-accent min-h-11 cursor-pointer border px-4 text-sm font-bold tracking-[0.12em] text-white uppercase transition"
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
    <main className="bg-page flex min-h-screen flex-col gap-6 p-4 text-white">
      <Header />

      {activeStream ? (
        <StreamCard activeStream={activeStream} />
      ) : (
        <section className="border-line-strong flex flex-col items-center gap-3 border border-dashed p-6 text-center">
          <h3 className="font-display text-xl font-normal text-white uppercase">
            No stream detected
          </h3>

          <p className="text-soft text-sm leading-relaxed">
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
          className="bg-surface animate-pulse space-y-4 p-4"
        >
          <div className="bg-surface-2 h-4 w-28" />

          <div className="space-y-3">
            <div className="bg-surface-2 h-3 w-full" />

            <div className="bg-surface-2 h-3 w-5/6" />

            <div className="bg-surface-2 h-3 w-3/4" />
          </div>

          <p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
            {isGenerating
              ? "Analyzing livestream..."
              : "Loading saved insights..."}
          </p>
        </section>
      ) : activeStreamInsights ? (
        <InsightsCard currentInsights={activeStreamInsights} />
      ) : (
        <section className="border-viewers bg-surface flex flex-col gap-3 border-t-4 p-4">
          <div className="flex items-center gap-2">
            <FiZap className="text-viewers-ink size-4" />

            <h2 className="text-sm font-bold tracking-[0.14em] text-white uppercase">
              AI Insights
            </h2>
          </div>

          <p className="text-soft text-sm leading-relaxed">
            Discover audience sentiment, trending conversations and important
            events from your livestream.
          </p>
        </section>
      )}

      {activeStream && (
        <button
          className="bg-accent text-page min-h-12 w-full cursor-pointer px-4 text-base font-bold tracking-[0.12em] uppercase transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isGenerating || isInsightsLoading}
          onClick={handleGenerateInsights}
          type="button"
        >
          {isGenerating ? "Generating Insights..." : "Generate Insights"}
        </button>
      )}

      {errorMessage && (
        <p className="border-live bg-live/10 border-l-4 p-3 text-sm text-white">
          {errorMessage}
        </p>
      )}

      {isMarketsLoading || isGenerating ? (
        <section
          aria-busy="true"
          className="bg-surface animate-pulse space-y-4 p-4"
        >
          <div className="bg-surface-2 h-4 w-32" />

          <div className="space-y-2">
            <div className="bg-surface-2 h-3 w-full" />

            <div className="bg-surface-2 h-3 w-3/4" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-surface-2 h-16" />

            <div className="bg-surface-2 h-16" />
          </div>

          <div className="bg-surface-2 h-11" />

          <p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
            {isGenerating
              ? "Generating predictions..."
              : "Loading predictions..."}
          </p>
        </section>
      ) : marketsError ? (
        <section className="border-live bg-live/10 space-y-3 border-l-4 p-4">
          <p className="text-live-ink text-sm font-bold tracking-[0.14em] uppercase">
            Unable to load predictions
          </p>

          <p className="text-soft text-sm">{marketsError}</p>

          <button
            className="border-line-strong hover:border-accent min-h-11 w-full cursor-pointer border text-sm font-bold tracking-[0.12em] text-white uppercase transition"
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
              className="border-line-strong hover:border-accent hover:text-accent flex min-h-12 w-full items-center justify-center border text-base font-bold tracking-[0.12em] text-white uppercase transition"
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

      <footer className="border-line mt-auto border-t pt-4 text-center">
        <p className="text-muted text-xs font-bold tracking-[0.2em]">
          CLUTCH · SIMULATION MODE
        </p>
      </footer>
    </main>
  );
}

export default App;
