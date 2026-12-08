import { FiBarChart2 } from "react-icons/fi";

const MESSAGES = {
  idle: "Generate insights to discover AI-powered prediction markets based on your livestream.",
  empty:
    "No suitable prediction markets right now. New markets appear here automatically as the livestream develops.",
  failed:
    "Prediction markets could not be generated. Try generating insights again.",
};

interface Props {
  state: keyof typeof MESSAGES;
}

const PredictionMarket: React.FC<Props> = ({ state }) => (
  <section className="border-line-strong flex flex-col gap-3 border border-dashed p-4">
    <div className="flex items-center gap-2">
      <FiBarChart2 className="text-accent size-4" />
      <h2 className="text-sm font-bold tracking-[0.14em] text-white uppercase">
        Prediction Markets
      </h2>
    </div>

    <p className="text-soft text-sm leading-relaxed">{MESSAGES[state]}</p>
  </section>
);

export default PredictionMarket;
