"use client";

import type { IMarketView } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import Link from "next/link";
import { FiClock } from "react-icons/fi";

interface Props {
  market: IMarketView;
  now: number | null;
}

const MarketCard: React.FC<Props> = ({ market, now }) => {
  const { data, isError, isLoading } = useMarketData(market.marketPda);

  const expiresAt =
    data?.endTs != null ? data.endTs * 1000 : market.expiresAt.getTime();

  const remainingSeconds =
    now === null ? null : Math.max(0, Math.ceil((expiresAt - now) / 1000));

  const isResolved = data?.resolved === true || market.status === "resolved";

  const isExpired = remainingSeconds === 0 || market.status === "expired";

  const status = isResolved ? "resolved" : isExpired ? "expired" : "active";

  const remainingTime =
    remainingSeconds === null
      ? "—"
      : `${Math.floor(remainingSeconds / 60)}m ${remainingSeconds % 60}s`;

  const probability = data?.probability;
  const yesPrice = data?.yesPrice;
  const noPrice = data?.noPrice;

  const hasPrice =
    typeof probability === "number" &&
    Number.isFinite(probability) &&
    typeof yesPrice === "number" &&
    Number.isFinite(yesPrice) &&
    typeof noPrice === "number" &&
    Number.isFinite(noPrice);

  const canTrade =
    status === "active" && now !== null && hasPrice && !isLoading && !isError;

  const showPrice = status === "active" && hasPrice && !isError;

  const actions = [
    {
      side: "yes",
      label: "Yes",
      price: yesPrice,
      className:
        "border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20",
    },
    {
      side: "no",
      label: "No",
      price: noPrice,
      className:
        "border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20",
    },
  ];

  return (
    <article className="flex shrink-0 flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 transition hover:border-zinc-700 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-1.5 text-xs capitalize ${
            status === "active" ? "text-emerald-400" : "text-zinc-300"
          }`}
        >
          {status}
        </span>

        <span className="flex items-center gap-1.5 text-xs text-zinc-300">
          <FiClock size={13} />

          {isResolved ? "Resolved" : isExpired ? "Ended" : remainingTime}
        </span>
      </div>

      <h3 className="text-sm leading-relaxed font-medium">{market.question}</h3>

      {isLoading ? (
        <div className="flex animate-pulse items-center justify-between">
          <div className="h-8 w-20 rounded-md bg-zinc-800" />
          <div className="h-3 w-24 rounded-md bg-zinc-800" />
        </div>
      ) : showPrice ? (
        <div className="flex items-center justify-between">
          <span className="text-2xl font-semibold text-emerald-400">
            {probability.toFixed(2)}%
          </span>

          <span className="text-xs text-zinc-500">YES probability</span>
        </div>
      ) : (
        <p className="text-xs text-zinc-500">
          {status === "active" ? "Price unavailable" : "Market closed"}
        </p>
      )}

      {showPrice ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-red-500/50">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(0, probability))}%`,
            }}
          />
        </div>
      ) : (
        <div
          className={`h-1.5 rounded-full bg-zinc-800 ${
            isLoading ? "animate-pulse" : ""
          }`}
        />
      )}

      {status === "active" && (
        <div className="grid grid-cols-2 gap-2">
          {actions.map(({ side, label, price, className }) => {
            const buttonClassName = `flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-medium transition ${className}`;

            const formattedPrice =
              showPrice && typeof price === "number"
                ? `${(price * 100).toFixed(2)}¢`
                : "—";

            if (!canTrade) {
              return (
                <button
                  className={`${buttonClassName} cursor-not-allowed opacity-50`}
                  disabled
                  key={side}
                  type="button"
                >
                  <span>{label}</span>
                  <span>{formattedPrice}</span>
                </button>
              );
            }

            return (
              <Link
                className={buttonClassName}
                href={`/markets/${market.marketPda}?side=${side}`}
                key={side}
              >
                <span>{label}</span>
                <span>{formattedPrice}</span>
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
};

export default MarketCard;
