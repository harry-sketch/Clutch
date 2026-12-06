"use client";

import { useState } from "react";
import PortfolioPnLChart from "./PortfolioPnLChart";

const chartData = [
  {
    time: "Dec 1",
    timestamp: "2026-12-01T10:00:00+05:30",
    pnl: 0,
  },
  {
    time: "Dec 3",
    timestamp: "2026-12-03T14:00:00+05:30",
    pnl: 0.12,
  },
  {
    time: "5:07 PM",
    timestamp: "2026-12-06T17:07:00+05:30",
    pnl: 0,
  },
  {
    time: "5:12 PM",
    timestamp: "2026-12-06T17:12:00+05:30",
    pnl: -0.27472,
  },
  {
    time: "5:16 PM",
    timestamp: "2026-12-06T17:16:00+05:30",
    pnl: -0.605118,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

const RANGE_DURATION = {
  "1D": DAY_MS,
  "1W": 7 * DAY_MS,
  "1M": 30 * DAY_MS,
} as const;

const TIME_RANGES = ["1D", "1W", "1M", "ALL"] as const;

type TimeRange = (typeof TIME_RANGES)[number];

const PortfolioPnL = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>("ALL");

  const cutoff =
    timeRange === "ALL" ? 0 : Date.now() - RANGE_DURATION[timeRange];

  const filteredChartData = chartData.filter(
    (point) => Date.parse(point.timestamp) >= cutoff,
  );

  const baseline =
    chartData.filter((point) => Date.parse(point.timestamp) < cutoff).at(-1)
      ?.pnl ?? 0;

  const lastPoint = filteredChartData.at(-1);

  const rangePnL = lastPoint ? lastPoint.pnl - baseline : null;

  const pnlColor =
    rangePnL === null || rangePnL === 0
      ? "text-zinc-400"
      : rangePnL > 0
        ? "text-emerald-400"
        : "text-red-400";

  const formattedPnL =
    rangePnL === null
      ? "—"
      : `${rangePnL < 0 ? "-" : rangePnL > 0 ? "+" : ""}$${Math.abs(
          rangePnL,
        ).toFixed(2)}`;

  return (
    <section className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-zinc-200">
          Realized Profit & Loss
        </p>

        <div className="flex items-center gap-1 sm:gap-2">
          {TIME_RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={timeRange === range}
              onClick={() => setTimeRange(range)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                timeRange === range
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-500 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <h2
          className={`text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl ${pnlColor}`}
        >
          {formattedPnL}
        </h2>

        <div className="mt-3 flex items-center gap-3">
          <span className="text-xs text-zinc-500">
            Realized returns for the selected period
          </span>
        </div>
      </div>

      <PortfolioPnLChart key={timeRange} chartData={filteredChartData} />

      <div className="mt-6 grid grid-cols-2 divide-x divide-zinc-800 border-t border-zinc-800 pt-5">
        <div>
          <p className="text-xs text-zinc-500">Realized P&L</p>

          <p className={`mt-2 text-xl font-semibold tabular-nums ${pnlColor}`}>
            {formattedPnL}
          </p>

          <p className="mt-1 text-xs text-zinc-600">Selected period</p>
        </div>

        <div className="pl-4 sm:pl-6">
          <p className="text-xs text-zinc-500">Unrealized P&L</p>

          <p className="mt-2 text-xl font-semibold text-white">—</p>

          <p className="mt-1 text-xs text-zinc-600">Not calculated yet</p>
        </div>
      </div>
    </section>
  );
};

export default PortfolioPnL;
