import type { IStreamContext } from "@phix/shared";
import { useEffect, useState } from "react";
import { FiClock, FiEye, FiUser } from "react-icons/fi";
import { SiKick, SiTwitch, SiYoutube } from "react-icons/si";
import { GET_STREAM_CONTEXT } from "@/types";
import "./App.css";

function App() {
  const [streamContext, setStreamContext] = useState<IStreamContext | null>(
    null,
  );

  useEffect(() => {
    const fetchContext = async () => {
      try {
        const context: IStreamContext | null =
          await browser.runtime.sendMessage({
            type: GET_STREAM_CONTEXT,
          });

        console.log({
          isLive: streamContext?.isLive,
          duration: streamContext?.duration,
        });

        setStreamContext(context);
      } catch (error) {
        console.error(error);
        setStreamContext(null);
      }
    };

    void fetchContext();
  }, [streamContext]);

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

  return (
    <main className="flex min-h-screen flex-col gap-6 bg-zinc-950 p-4 text-zinc-50">
      <header className="flex flex-col gap-2 border-b border-zinc-800 pb-5">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black tracking-tight text-lime-400">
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
                className="border-b border-zinc-300 text-xs text-zinc-300 hover:text-lime-400"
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
                    <FiUser className="size-5 text-lime-400" />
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
                    <FiEye className="size-5 text-lime-400" />
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-zinc-200">Watching now</span>

                    <span className="text-base font-semibold text-lime-400 tabular-nums">
                      {streamContext.viewerCount.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {streamContext.isLive && streamContext.duration && (
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-zinc-800">
                    <FiClock className="size-5 text-lime-400" />
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-zinc-200">
                      Stream started
                    </span>

                    <span className="text-sm font-semibold text-zinc-100">
                      {streamContext.duration} ago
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

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">AI Insights</h2>

          <span className="rounded-lg bg-zinc-800 px-2 py-1 text-[10px] text-zinc-200">
            Coming soon
          </span>
        </div>

        <p className="text-sm leading-relaxed text-zinc-400">
          Intelligent insights powered by your stream context.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-800 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Prediction Markets</h2>

          <span className="rounded-lg bg-zinc-800 px-2 py-1 text-[10px] text-zinc-300">
            Coming soon
          </span>
        </div>

        <p className="text-sm leading-relaxed text-zinc-400">
          Predict upcoming moments without leaving your stream.
        </p>
      </section>

      <footer className="mt-auto border-t border-zinc-800 pt-4 text-center">
        <p className="text-[10px] tracking-widest text-zinc-200">
          PHIX · SIMULATION MODE
        </p>
      </footer>
    </main>
  );
}

export default App;
