"use client";

import type { TPeriod } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useId, useState } from "react";
import { useMarketPriceHistory } from "../../_hooks/useMarketPriceHistory";
import MarketStats from "./MarketStats";

const PERIODS: TPeriod[] = ["5M", "15M", "1H", "ALL"];

interface Props {
  marketPda: string;
}

export const MarketChart: React.FC<Props> = ({ marketPda }) => {
  const [period, setPeriod] = useState<TPeriod>("1H");

  const gradientId = useId();

  const {
    data: graphData,
    isLoading,
    isError,
    refetch,
  } = useMarketPriceHistory(marketPda, period);

  const { data, isLoading: isPriceLoading } = useMarketData(marketPda);

  const history = graphData ?? [];

  const firstSnapshot = history[0];
  const lastSnapshot = history[history.length - 1];

  const firstTime = firstSnapshot?.recordedAt.getTime() ?? 0;
  const lastTime = lastSnapshot?.recordedAt.getTime() ?? 0;

  const timeRange = Math.max(lastTime - firstTime, 1);

  const liveProbability = data?.probability;

  const probability =
    liveProbability ?? (lastSnapshot ? lastSnapshot.yesPrice * 100 : null);

  const hasHistory = history.length > 1 && lastTime > firstTime;

  // Use actual historical prices when available.
  const points = history.map(({ recordedAt, yesPrice }) => ({
    x: 20 + ((recordedAt.getTime() - firstTime) / timeRange) * 680,
    y: 270 - yesPrice * 250,
  }));

  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(" ");

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  // Dynamic gradient area.
  const areaPath =
    hasHistory && firstPoint && lastPoint
      ? `M${linePoints.replaceAll(" ", " L")}
         L${lastPoint.x},270
         L${firstPoint.x},270 Z`
      : null;

  // Actual price reference when insufficient history exists.
  const referencePrice =
    lastSnapshot?.yesPrice ??
    (liveProbability != null ? liveProbability / 100 : null);

  const referenceY = referencePrice != null ? 270 - referencePrice * 250 : null;

  const showLoading =
    (isLoading || isPriceLoading) && !hasHistory && referenceY === null;

  return (
    <div className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      {/* Chart Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-400">
            {liveProbability == null && lastSnapshot
              ? "Last recorded YES probability"
              : "YES probability"}
          </p>

          <div className="mt-2 flex items-center gap-3">
            {isPriceLoading && probability === null ? (
              <div className="h-9 w-28 animate-pulse rounded-lg bg-zinc-800" />
            ) : (
              <h2 className="text-3xl font-semibold text-emerald-400">
                {probability != null ? `${probability.toFixed(2)}%` : "—"}
              </h2>
            )}
          </div>
        </div>

        <span className="text-xs text-zinc-500">
          {hasHistory ? "Price history" : "Price reference"}
        </span>
      </div>

      {/* Chart */}
      <div className="mt-4">
        <div className="relative h-52 w-full xl:h-60">
          {showLoading ? (
            <div className="flex h-full animate-pulse flex-col justify-between py-5">
              {[0, 1, 2, 3, 4].map((item) => (
                <div className="h-px w-full bg-zinc-800" key={item} />
              ))}
            </div>
          ) : (
            <svg
              aria-label="Market probability chart"
              className="h-full w-full"
              role="img"
              viewBox="0 0 760 300"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />

                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 25, 50, 75, 100].map((value) => (
                <g key={value}>
                  <line
                    stroke="#27272a"
                    strokeDasharray="4 6"
                    x1="20"
                    x2="700"
                    y1={270 - value * 2.5}
                    y2={270 - value * 2.5}
                  />

                  <text
                    fill="#71717a"
                    fontSize="12"
                    x="715"
                    y={275 - value * 2.5}
                  >
                    {value}%
                  </text>
                </g>
              ))}

              {/* Historical Chart */}
              {hasHistory && (
                <>
                  {areaPath && (
                    <path d={areaPath} fill={`url(#${gradientId})`} />
                  )}

                  <polyline
                    fill="none"
                    points={linePoints}
                    stroke="#34d399"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="3"
                  />

                  {lastPoint && (
                    <circle
                      cx={lastPoint.x}
                      cy={lastPoint.y}
                      fill="#34d399"
                      r="5"
                    />
                  )}
                </>
              )}

              {!hasHistory && referenceY !== null && (
                <>
                  <line
                    stroke="#34d399"
                    strokeDasharray="8 6"
                    strokeLinecap="round"
                    strokeWidth="2.5"
                    x1="20"
                    x2="700"
                    y1={referenceY}
                    y2={referenceY}
                  />

                  <circle cx="700" cy={referenceY} fill="#34d399" r="5" />
                </>
              )}
            </svg>
          )}

          {!showLoading && !hasHistory && referenceY === null && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="rounded-lg bg-zinc-950/80 px-4 py-2 text-sm text-zinc-400">
                {isError
                  ? "Unable to load price history"
                  : "No price data available"}
              </p>
            </div>
          )}
        </div>

        <div
          aria-live="polite"
          className="flex min-h-5 items-center justify-center text-xs text-zinc-500"
        >
          {isError ? (
            <button
              className="cursor-pointer text-rose-400 hover:underline"
              onClick={() => void refetch()}
              type="button"
            >
              Failed to refresh price history. Retry
            </button>
          ) : isLoading ? (
            <span>Loading price history...</span>
          ) : !hasHistory && referenceY !== null ? (
            <span>Price reference · Insufficient historical data</span>
          ) : null}
        </div>

        {hasHistory && (
          <div className="flex justify-between text-xs text-zinc-500">
            <span>Earlier</span>
            <span>Latest recorded</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        {PERIODS.map((item) => (
          <button
            aria-pressed={period === item}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              period === item
                ? "bg-zinc-800 text-white"
                : "text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300"
            }`}
            key={item}
            onClick={() => setPeriod(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      <MarketStats
        liquidity={data?.liquidity ?? null}
        status={data?.status ?? null}
        volume={data?.volume ?? null}
      />
    </div>
  );
};
