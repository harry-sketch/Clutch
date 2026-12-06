interface Props {
	chartData: {
		time: string;
		pnl: number;
	}[];
}

const PortfolioPnLChart = ({ chartData }: Props) => {
	const width = 650;
	const height = 220;
	const padding = 20;
	const rightPadding = 65;

	const values = chartData.map((item) => item.pnl);

	const min = Math.min(0, ...values);
	const max = Math.max(0, ...values);
	const range = max - min || 1;

	const totalPnL = chartData.at(-1)?.pnl ?? 0;
	const color = totalPnL >= 0 ? "#34d399" : "#f87171";

	const points = chartData.map((item, index) => ({
		...item,
		x:
			padding +
			(index / Math.max(chartData.length - 1, 1)) *
				(width - padding - rightPadding),
		y: padding + ((max - item.pnl) / range) * (height - padding * 2),
	}));

	const linePath = points
		.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
		.join(" ");

	const firstPoint = points[0];
	const lastPoint = points.at(-1);

	if (!firstPoint || !lastPoint) return null;

	const areaPath = `
    ${linePath}
    L ${lastPoint.x} ${height - padding}
    L ${firstPoint.x} ${height - padding}
    Z
  `;

	return (
		<div className="mt-8">
			<svg
				aria-label="Realized profit and loss chart preview"
				className="h-40 w-full sm:h-52"
				role="img"
				viewBox={`0 0 ${width} ${height}`}
			>
				<defs>
					<linearGradient
						id="portfolio-pnl-gradient"
						x1="0%"
						x2="0%"
						y1="0%"
						y2="100%"
					>
						<stop offset="0%" stopColor={color} stopOpacity="0.2" />
						<stop offset="100%" stopColor={color} stopOpacity="0" />
					</linearGradient>
				</defs>

				{Array.from({ length: 5 }, (_, index) => {
					const y = padding + (index / 4) * (height - padding * 2);

					const value = max - (index / 4) * range;

					return (
						<g key={y}>
							<line
								stroke="#27272a"
								strokeDasharray="4 6"
								x1={padding}
								x2={width - rightPadding}
								y1={y}
								y2={y}
							/>

							<text
								fill="#71717a"
								fontSize="11"
								x={width - rightPadding + 12}
								y={y + 4}
							>
								{value < 0 ? "-" : ""}${Math.abs(value).toFixed(2)}
							</text>
						</g>
					);
				})}

				{/* Gradient area */}
				<path d={areaPath} fill="url(#portfolio-pnl-gradient)" />

				{/* Performance line */}
				<path
					d={linePath}
					fill="none"
					stroke={color}
					strokeLinecap="round"
					strokeLinejoin="round"
					strokeWidth="2.5"
				/>

				{/* Data points */}
				{points.map((point) => (
					<circle
						className="cursor-pointer"
						cx={point.x}
						cy={point.y}
						fill={color}
						key={point.time}
						r="4"
					>
						<title>{`${point.time} | P&L: ${point.pnl.toFixed(6)} USDC`}</title>
					</circle>
				))}
			</svg>

			<div className="flex justify-between text-xs text-zinc-500">
				<span>{chartData[0]?.time}</span>
				<span>{chartData.at(-1)?.time}</span>
			</div>
		</div>
	);
};

export default PortfolioPnLChart;
