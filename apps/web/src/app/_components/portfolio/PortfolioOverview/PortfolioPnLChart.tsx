import { useId, useState } from "react";

interface Props {
  chartData: {
    time: string;
    pnl: number;
  }[];
}

const PortfolioPnLChart = ({ chartData }: Props) => {
  const [activePoint, setActivePoint] = useState<number | null>(null);
  const gradientId = useId();

  if (chartData.length === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 sm:h-52">
        <p className="text-sm font-medium text-zinc-300">No trading activity</p>

        <p className="text-center text-xs text-zinc-500">
          No trades found for the selected period.
        </p>
      </div>
    );
  }

  const width = 650;
  const height = 220;
  const padding = 20;
  const rightPadding = 65;

  const values = chartData.map((item) => item.pnl);

  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;

  const totalPnL = chartData.at(-1)?.pnl ?? 0;

  const color =
    totalPnL === 0 ? "#a1a1aa" : totalPnL > 0 ? "#34d399" : "#f87171";

  const points = chartData.map((item, index) => ({
    ...item,
    x:
      chartData.length === 1
        ? (padding + width - rightPadding) / 2
        : padding +
          (index / (chartData.length - 1)) * (width - padding - rightPadding),
    y: padding + ((max - item.pnl) / range) * (height - padding * 2),
  }));

  const hoveredPoint = activePoint !== null ? points[activePoint] : null;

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

  const tooltipWidth = 170;
  const tooltipHeight = 54;

  const tooltipX = hoveredPoint
    ? Math.max(
        padding,
        Math.min(
          hoveredPoint.x - tooltipWidth / 2,
          width - rightPadding - tooltipWidth,
        ),
      )
    : 0;

  const tooltipY = hoveredPoint
    ? Math.max(padding, hoveredPoint.y - tooltipHeight - 12)
    : 0;

  return (
    <div className="mt-8">
      <svg
        aria-label="Realized profit and loss chart preview"
        className="h-40 w-full sm:h-52"
        role="img"
        viewBox={`0 0 ${width} ${height}`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" x2="0%" y1="0%" y2="100%">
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

        {points.length > 1 && (
          <path d={areaPath} fill={`url(#${gradientId})`} />
        )}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />

        {hoveredPoint && (
          <line
            x1={hoveredPoint.x}
            x2={hoveredPoint.x}
            y1={padding}
            y2={height - padding}
            stroke="#71717a"
            strokeWidth={1}
            strokeDasharray="4 4"
            pointerEvents="none"
          />
        )}

        {points.map((point, index) => (
          <g key={point.time}>
            <circle
              cx={point.x}
              cy={point.y}
              r={activePoint === index ? 5 : 3}
              fill={color}
              pointerEvents="none"
            />

            <circle
              cx={point.x}
              cy={point.y}
              r={14}
              fill="transparent"
              className="cursor-crosshair"
              onPointerEnter={() => setActivePoint(index)}
              onPointerLeave={() => setActivePoint(null)}
              onPointerDown={() => setActivePoint(index)}
              onPointerCancel={() => setActivePoint(null)}
            />
          </g>
        ))}

        {hoveredPoint && (
          <g
            transform={`translate(${tooltipX}, ${tooltipY})`}
            pointerEvents="none"
          >
            <rect
              width={tooltipWidth}
              height={tooltipHeight}
              rx={8}
              fill="#18181b"
              stroke="#3f3f46"
            />

            <text x={12} y={19} fill="#a1a1aa" fontSize={11}>
              {hoveredPoint.time}
            </text>

            <text
              x={12}
              y={39}
              fill={hoveredPoint.pnl >= 0 ? "#34d399" : "#f87171"}
              fontSize={14}
              fontWeight={600}
            >
              {`${hoveredPoint.pnl >= 0 ? "+" : "-"}$${Math.abs(
                hoveredPoint.pnl,
              ).toFixed(4)}`}
            </text>
          </g>
        )}
      </svg>

      <div className="flex justify-between text-xs text-zinc-500">
        <span>{chartData[0]?.time}</span>
        <span>{chartData.at(-1)?.time}</span>
      </div>
    </div>
  );
};

export default PortfolioPnLChart;
