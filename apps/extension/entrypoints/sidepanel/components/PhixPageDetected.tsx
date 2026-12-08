import { FiMonitor } from "react-icons/fi";

const PhixPageDetected = () => (
  <section className="flex h-screen flex-col items-center justify-center gap-4 rounded-lg border border-zinc-800 bg-zinc-900/50 px-5 py-10 text-center">
    <div className="flex size-16 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10">
      <FiMonitor className="size-7 text-emerald-400" />
    </div>

    <div className="flex flex-col gap-2">
      <h2 className="text-base font-semibold text-zinc-100">
        You're already on Clutch
      </h2>

      <p className="text-xs leading-relaxed text-zinc-400">
        Explore predictions, connect your wallet and trade directly from the web
        app.
      </p>
    </div>
  </section>
);

export default PhixPageDetected;
