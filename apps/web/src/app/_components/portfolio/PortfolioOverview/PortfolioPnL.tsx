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
			? "text-muted"
			: rangePnL > 0
				? "text-yes-ink"
				: "text-live-ink";

	const formattedPnL =
		rangePnL === null
			? "—"
			: `${rangePnL < 0 ? "-" : rangePnL > 0 ? "+" : ""}$${Math.abs(
					rangePnL,
				).toFixed(2)}`;

	const unrealizedPnLColor =
		unrealizedPnlData === null || unrealizedPnlData === 0
			? "text-muted"
			: unrealizedPnlData > 0
				? "text-yes-ink"
				: "text-live-ink";

	const getUnrealizedPnLDisplay = () => {
		if (!isConnected) {
			return "—";
		}

		if (isUnrealizedPnLLoading) {
			return <div className="bg-line h-7 w-24 animate-pulse" />;
		}

		if (isUnrealizedPnLError || unrealizedPnlData === null) {
			return "Unavailable";
		}

		return `${unrealizedPnlData < 0 ? "-" : unrealizedPnlData > 0 ? "+" : ""}$${Math.abs(unrealizedPnlData).toFixed(2)}`;
	};

	return (
		<section className="bg-surface min-w-0 p-4 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<p className="text-sm font-medium text-white">Realized Profit & Loss</p>

				<div className="flex items-center gap-1 sm:gap-2">
					{TIME_RANGES.map((range) => (
						<button
							aria-pressed={timeRange === range}
							className={`cursor-pointer px-3 py-2 text-xs font-medium transition-colors ${
								timeRange === range
									? "bg-line text-white"
									: "text-muted hover:bg-surface hover:text-white"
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
					className={`font-display text-5xl uppercase tabular-nums sm:text-6xl ${pnlColor}`}
				>
					{formattedPnL}
				</h2>

				<div className="mt-3 flex items-center gap-3">
					<span className="text-muted text-xs">
						Realized returns for the selected period
					</span>
				</div>
			</div>

			{isLoading ? (
				<div className="bg-line mt-8 h-52 animate-pulse" />
			) : !isConnected ? (
				<div className="flex h-52 items-center justify-center">
					<p className="text-muted text-sm">
						Connect your wallet to view performance
					</p>
				</div>
			) : isError ? (
				<div className="flex h-52 items-center justify-center">
					<p className="text-live-ink text-sm">
						Unable to load trading performance
					</p>
				</div>
			) : (
				<PortfolioPnLChart chartData={filteredChartData} key={timeRange} />
			)}

			<div className="divide-line border-line mt-6 grid grid-cols-2 divide-x border-t pt-5">
				<div>
					<p className="text-muted text-xs">Realized P&L</p>

					<p
						className={`font-display mt-2 text-2xl uppercase tabular-nums ${pnlColor}`}
					>
						{formattedPnL}
					</p>

					<p className="text-muted mt-1 text-xs">Selected period</p>
				</div>

				<div className="pl-4 sm:pl-6">
					<p className="text-muted text-xs">Unrealized P&L</p>

					<div
						className={`font-display mt-2 text-2xl uppercase tabular-nums ${unrealizedPnLColor}`}
					>
						{getUnrealizedPnLDisplay()}
					</div>

					<p className="text-muted mt-1 text-xs">
						Based on current market prices
					</p>
				</div>
			</div>
		</section>
	);
};

export default PortfolioPnL;
