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
  const { activeStream, isPhixPage } = useActiveStream();

  console.log("Phix Detection:", {
    activeStream,
    isPhixPage,
  });

  const streamKey = getStreamKey(activeStream);

  const streamKeyRef = useRef(streamKey);

  useLayoutEffect(() => {
    streamKeyRef.current = streamKey;
  }, [streamKey]);

  const { fetchMarkets, activeStreamMarkets } = useMarkets(
    activeStream,
    streamKeyRef,
  );

  const {
    activeStreamInsights,
    errorMessage,
    handleGenerateInsights,
    isGenerating,
  } = useInsights(activeStream, streamKeyRef, fetchMarkets);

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
      {activeStreamInsights ? (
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
          disabled={isGenerating}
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

      {activeStreamMarkets.length > 0 ? (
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
        <PredictionMarket />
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
