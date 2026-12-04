import { FiBarChart2 } from "react-icons/fi";

const PredictionMarket = () => (
  <section className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 p-4">
    <div className="flex items-center gap-2">
      <FiBarChart2 className="size-4 text-emerald-400" />
      <h2 className="text-sm font-semibold">Prediction Markets</h2>
    </div>

    <p className="text-xs leading-relaxed text-zinc-400">
      Generate insights to discover AI-powered prediction markets based on your
      livestream.
    </p>
  </section>
);

export default PredictionMarket;
