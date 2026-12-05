import MarketStats from "./MarketStats";

export const MarketChart = () => {
  return (
    <div className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-400">YES probability</p>

          <div className="mt-2 flex items-center gap-3">
            <h2 className="text-3xl font-semibold text-emerald-400">64%</h2>

            <span className="text-sm text-emerald-400">+14%</span>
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

          <path
            d="M20 145 L70 155 L120 130 L170 145 L220 120 L270 135 L320 100 L370 115 L420 95 L470 120 L520 105 L570 125 L620 95 L660 120 L700 110 L700 270 L20 270 Z"
            fill="url(#chartGradient)"
          />

          <polyline
            fill="none"
            points="20,145 70,155 120,130 170,145 220,120 270,135 320,100 370,115 420,95 470,120 520,105 570,125 620,95 660,120 700,110"
            stroke="#34d399"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />

          <circle cx="700" cy="110" fill="#34d399" r="5" />
        </svg>

        <div className="flex justify-between text-xs text-zinc-500">
          <span>Earlier</span>
          <span>Now</span>
        </div>
      </div>

      {/* Timeframe Filters */}
      <div className="mt-3 flex gap-2">
        {["5M", "15M", "1H", "ALL"].map((period) => (
          <button
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              period === "1H" ? "bg-zinc-800 text-white" : "text-zinc-500"
            }`}
            key={period}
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
