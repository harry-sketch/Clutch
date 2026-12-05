import type { IMarket } from "@web/types";
import Link from "next/link";
import { FiClock } from "react-icons/fi";

interface Props {
  market: IMarket;
}

const MarketCard: React.FC<Props> = ({ market }) => {
  return (
    <article
      className="flex shrink-0 flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 transition hover:border-zinc-700 sm:p-4"
      key={market.id}
    >
      {/* Status & Timer */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          Active
        </span>

        <span className="flex items-center gap-1.5 text-xs text-zinc-500">
          <FiClock size={13} />
          {market.remaining}
        </span>
      </div>

      {/* Question */}
      <h3 className="text-sm leading-relaxed font-medium">{market.question}</h3>

      {/* Probability */}
      <div className="flex items-center justify-between">
        <span className="text-2xl font-semibold text-emerald-400">
          {market.probability}%
        </span>

        <span className="text-xs text-zinc-500">YES probability</span>
      </div>

      {/* Probability Bar */}
      <div className="h-1.5 overflow-hidden rounded-full bg-red-500/50">
        <div
          className="h-full rounded-full bg-emerald-400"
          style={{
            width: `${market.probability}%`,
          }}
        />
      </div>

      {/* YES / NO */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2.5 text-sm font-medium text-emerald-400 transition hover:bg-emerald-500/20"
          href={`/markets/${market.id}?side=yes`}
        >
          <span>Yes</span>
          <span>{market.probability}¢</span>
        </Link>

        <Link
          className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/20"
          href={`/markets/${market.id}?side=no`}
        >
          <span>No</span>
          <span>{100 - market.probability}¢</span>
        </Link>
      </div>

      {/* Card Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3 text-[11px] text-zinc-500">
        <span>{market.volume} USDC Vol.</span>
        <span>AI Generated</span>
      </div>
    </article>
  );
};

export default MarketCard;
