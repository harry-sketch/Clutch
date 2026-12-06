"use client";

import { useState } from "react";
import PortfolioPnLChart from "./PortfolioPnLChart";

interface Props {
	chartData: {
		timestamp: string;
		pnl: number;
	}[];
	isLoading: boolean;
	isError: boolean;
	isConnected: boolean;
	isUnrealizedPnLError: boolean;
	isUnrealizedPnLLoading: boolean;
	unrealizedPnlData: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const RANGE_DURATION = {
	"1D": DAY_MS,
	"1W": 7 * DAY_MS,
	"1M": 30 * DAY_MS,
} as const;

const TIME_RANGES = ["1D", "1W", "1M", "ALL"] as const;

type TimeRange = (typeof TIME_RANGES)[number];

const PortfolioPnL = ({
	chartData,
	isConnected,
	isError,
	isLoading,
	isUnrealizedPnLError,
	isUnrealizedPnLLoading,
	unrealizedPnlData,
}: Props) => {
	const [timeRange, setTimeRange] = useState<TimeRange>("ALL");

	const cutoff =
		timeRange === "ALL" ? 0 : Date.now() - RANGE_DURATION[timeRange];

	const baseline =
		chartData.filter((point) => Date.parse(point.timestamp) < cutoff).at(-1)
			?.pnl ?? 0;

	const filteredChartData = chartData
		.filter((point) => Date.parse(point.timestamp) >= cutoff)
		.map((point) => ({
			timestamp: point.timestamp,
			time: new Date(point.timestamp).toLocaleString("en-IN", {
				day: "numeric",
				month: "short",
				hour: "numeric",
				minute: "2-digit",
			}),
			pnl: point.pnl - baseline,
		}));

	const rangePnL =
		isLoading || isError || !isConnected
			? null
			: (filteredChartData.at(-1)?.pnl ?? 0);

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

	const unrealizedPnLColor =
		unrealizedPnlData === null || unrealizedPnlData === 0
			? "text-zinc-400"
			: unrealizedPnlData > 0
				? "text-emerald-400"
				: "text-red-400";

	const getUnrealizedPnLDisplay = () => {
		if (!isConnected) {
			return "—";
		}

		if (isUnrealizedPnLLoading) {
			return <div className="h-7 w-24 animate-pulse rounded-md bg-zinc-800" />;
		}

		if (isUnrealizedPnLError || unrealizedPnlData === null) {
			return "Unavailable";
		}

		return `${unrealizedPnlData < 0 ? "-" : unrealizedPnlData > 0 ? "+" : ""}$${Math.abs(unrealizedPnlData).toFixed(2)}`;
	};

	return (
		<section className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="text-sm font-medium text-zinc-200">
					Realized Profit & Loss
				</p>

				<div className="flex items-center gap-1 sm:gap-2">
					{TIME_RANGES.map((range) => (
						<button
							aria-pressed={timeRange === range}
							className={`cursor-pointer rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
								timeRange === range
									? "bg-zinc-800 text-white"
									: "text-zinc-500 hover:bg-zinc-900 hover:text-white"
							}`}
							key={range}
							onClick={() => setTimeRange(range)}
							type="button"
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

			{isLoading ? (
				<div className="mt-8 h-52 animate-pulse rounded-xl bg-zinc-900" />
			) : !isConnected ? (
				<div className="flex h-52 items-center justify-center">
					<p className="text-sm text-zinc-500">
						Connect your wallet to view performance
					</p>
				</div>
			) : isError ? (
				<div className="flex h-52 items-center justify-center">
					<p className="text-sm text-red-400">
						Unable to load trading performance
					</p>
				</div>
			) : (
				<PortfolioPnLChart chartData={filteredChartData} key={timeRange} />
			)}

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

					<div
						className={`mt-2 text-xl font-semibold tabular-nums ${unrealizedPnLColor}`}
					>
						{getUnrealizedPnLDisplay()}
					</div>

					<p className="mt-1 text-xs text-zinc-600">
						Based on current market prices
					</p>
				</div>
			</div>
		</section>
	);
};

export default PortfolioPnL;
