import { FiZap } from "react-icons/fi";

const StreamInsights = () => (
  <section className="flex shrink-0 flex-col gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <FiZap className="text-emerald-400" size={18} />

        <h2 className="text-sm font-semibold">AI Stream Insights</h2>
      </div>

      <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-400">
        AI Generated
      </span>
    </div>

    <div className="grid gap-4 sm:gap-5 xl:grid-cols-[500px_minmax(0,1fr)]">
      <div className="flex flex-col justify-center gap-4 rounded-lg border border-zinc-800 bg-zinc-950/50 p-5">
        <span className="text-sm text-zinc-400">Audience Sentiment</span>

        <div className="flex items-end gap-3">
          <span className="text-4xl font-semibold text-emerald-400">82%</span>

          <span className="pb-1 text-sm text-emerald-400">Positive</span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full w-[82%] rounded-full bg-emerald-400" />
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-3">
        <h3 className="text-sm font-medium">Stream Summary</h3>

        <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
          The audience is actively discussing upcoming missions, vehicle
          challenges and possible encounters with military vehicles.
        </p>

        <div className="flex flex-wrap gap-2">
          {["GTA V", "Military Base", "Vehicles", "Missions"].map((topic) => (
            <span
              className="rounded-md border border-zinc-800 bg-zinc-800/50 px-2.5 py-1 text-xs text-zinc-400"
              key={topic}
            >
              {topic}
            </span>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default StreamInsights;
