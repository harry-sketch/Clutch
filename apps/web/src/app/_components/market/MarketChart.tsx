"use client";

import type { TPeriod } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useState } from "react";
import { useMarketPriceHistory } from "../../_hooks/useMarketPriceHistory";
import MarketStats from "./MarketStats";

const PERIODS: TPeriod[] = ["5M", "15M", "1H", "ALL"];

interface Props {
	marketPda: string;
}

export const MarketChart: React.FC<Props> = ({ marketPda }) => {
	const [period, setPeriod] = useState<TPeriod>("1H");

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

	// Filled area under the price line.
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
		<div className="bg-surface shrink-0 p-4">
			{/* Chart Header */}
			<div className="flex items-start justify-between">
				<div>
					<p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
						{liveProbability == null && lastSnapshot
							? "Last recorded YES probability"
							: "YES probability"}
					</p>

					<div className="mt-2 flex items-center gap-3">
						{isPriceLoading && probability === null ? (
							<div className="bg-line h-9 w-28 animate-pulse" />
						) : (
							<h2 className="font-display text-5xl leading-none text-white uppercase tabular-nums">
								{probability != null ? `${probability.toFixed(2)}%` : "—"}
							</h2>
						)}
					</div>
				</div>

				<span className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					{hasHistory ? "Price history" : "Price reference"}
				</span>
			</div>

			{/* Chart */}
			<div className="mt-4">
				<div className="relative h-52 w-full xl:h-60">
					{showLoading ? (
						<div className="flex h-full animate-pulse flex-col justify-between py-5">
							{[0, 1, 2, 3, 4].map((item) => (
								<div className="bg-line h-px w-full" key={item} />
							))}
						</div>
					) : (
						<svg
							aria-label="Market probability chart"
							className="h-full w-full"
							role="img"
							viewBox="0 0 760 300"
						>
							{/* Grid Lines */}
							{[0, 25, 50, 75, 100].map((value) => (
								<g key={value}>
									<line
										stroke="#1e2742"
										strokeDasharray="4 6"
										x1="20"
										x2="700"
										y1={270 - value * 2.5}
										y2={270 - value * 2.5}
									/>

									<text
										fill="#8fa0c8"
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
										<path d={areaPath} fill="#1f9d55" fillOpacity="0.16" />
									)}

									<polyline
										fill="none"
										points={linePoints}
										stroke="#4fd18b"
										strokeLinecap="square"
										strokeLinejoin="miter"
										strokeWidth="3"
									/>

									{lastPoint && (
										<circle
											cx={lastPoint.x}
											cy={lastPoint.y}
											fill="#f5d90a"
											r="5"
										/>
									)}
								</>
							)}

							{!hasHistory && referenceY !== null && (
								<>
									<line
										stroke="#4fd18b"
										strokeDasharray="8 6"
										strokeLinecap="round"
										strokeWidth="2.5"
										x1="20"
										x2="700"
										y1={referenceY}
										y2={referenceY}
									/>

									<circle cx="700" cy={referenceY} fill="#f5d90a" r="5" />
								</>
							)}
						</svg>
					)}

					{!showLoading && !hasHistory && referenceY === null && (
						<div className="absolute inset-0 flex items-center justify-center">
							<p className="bg-page text-muted px-4 py-2 text-sm">
								{isError
									? "Unable to load price history"
									: "No price data available"}
							</p>
						</div>
					)}
				</div>

				<div
					aria-live="polite"
					className="text-muted flex min-h-5 items-center justify-center text-xs"
				>
					{isError ? (
						<button
							className="text-live-ink cursor-pointer hover:underline"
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
					<div className="text-muted flex justify-between text-xs">
						<span>Earlier</span>
						<span>Latest recorded</span>
					</div>
				)}
			</div>

			<div className="mt-3 flex gap-1">
				{PERIODS.map((item) => (
					<button
						aria-pressed={period === item}
						className={`min-h-11 min-w-12 cursor-pointer px-3 text-sm font-bold tracking-wider transition-colors ${
							period === item
								? "text-page bg-white"
								: "text-muted hover:bg-surface-2 hover:text-soft"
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
