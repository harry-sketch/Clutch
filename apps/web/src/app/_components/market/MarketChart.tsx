"use client";

import type { TPeriod } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useState } from "react";
import { useMarketPriceHistory } from "../../_hooks/useMarketPriceHistory";
import MarketStats from "./MarketStats";

interface Props {
  marketPda: string;
}

export const MarketChart: React.FC<Props> = ({ marketPda }) => {
  const [period, setPeriod] = useState<TPeriod>("1H");

  const { data: graphData } = useMarketPriceHistory(marketPda, period);

  const history = graphData ?? [];

  const firstTime = history[0]?.recordedAt.getTime() ?? 0;

  const lastTime = history[history.length - 1]?.recordedAt.getTime() ?? 0;

  const timeRange = Math.max(lastTime - firstTime, 1);

  const points = history.map(({ recordedAt, yesPrice }) => ({
    x: 20 + ((recordedAt.getTime() - firstTime) / timeRange) * 680,
    y: 270 - yesPrice * 250,
  }));

  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(" ");

  const lastPoint = points[points.length - 1];

  const { data } = useMarketData(marketPda);

  const probability = data?.probability;

  return (
    <div className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-400">YES probability</p>

          <div className="mt-2 flex items-center gap-3">
            <h2 className="text-3xl font-semibold text-emerald-400">
              {probability?.toFixed(2)}%
            </h2>
          </div>
        </div>

        <span className="text-xs text-zinc-500">Demo chart</span>
      </div>

      {/* Static Chart */}
      <div className="mt-4">
        <svg
          aria-label="Demo probability chart"
          className="h-52 w-full xl:h-60"
          role="img"
          viewBox="0 0 760 300"
        >
          <defs>
            <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>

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

              <text fill="#71717a" fontSize="12" x="715" y={275 - value * 2.5}>
                {value}%
              </text>
            </g>
          ))}

          <polyline
            fill="none"
            points={linePoints}
            stroke="#34d399"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />

          {lastPoint && (
            <circle cx={lastPoint.x} cy={lastPoint.y} fill="#34d399" r="5" />
          )}
        </svg>

        <div className="flex justify-between text-xs text-zinc-500">
          <span>Earlier</span>
          <span>Now</span>
        </div>
      </div>

      {/* Timeframe Filters */}
      <div className="mt-3 flex gap-2">
        {(["5M", "15M", "1H", "ALL"] as TPeriod[]).map((item) => (
          <button
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              period === item ? "bg-zinc-800 text-white" : "text-zinc-500"
            }`}
            key={period}
            onClick={() => setPeriod(item)}
            type="button"
          >
            {period}
          </button>
        ))}
      </div>

      <MarketStats />
    </div>
  );
};
