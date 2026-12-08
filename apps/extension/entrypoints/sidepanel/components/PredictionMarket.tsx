import { FiBarChart2 } from "react-icons/fi";

const MESSAGES = {
  idle:
    "Generate insights to discover AI-powered prediction markets based on your livestream.",
  empty:
    "No suitable prediction markets right now. New markets appear here automatically as the livestream develops.",
  failed:
    "Prediction markets could not be generated. Try generating insights again.",
};

interface Props {
  state: keyof typeof MESSAGES;
}

const PredictionMarket: React.FC<Props> = ({ state }) => (
  <section className="flex flex-col gap-3 rounded-xl border border-dashed border-zinc-800 p-4">
    <div className="flex items-center gap-2">
      <FiBarChart2 className="size-4 text-emerald-400" />
      <h2 className="text-sm font-semibold">Prediction Markets</h2>
    </div>

    <p className="text-xs leading-relaxed text-zinc-400">{MESSAGES[state]}</p>
  </section>
);

export default PredictionMarket;
