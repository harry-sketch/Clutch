import PortfolioPnLChart from "./PortfolioPnLChart";

const chartData = [
	{ time: "5:07 PM", pnl: 0 },
	{ time: "5:09 PM", pnl: 0.03416 },
	{ time: "5:12 PM", pnl: -0.27472 },
	{ time: "5:16 PM", pnl: -0.605118 },
];

const PortfolioPnL = () => {
	return (
		<section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
			<div className="flex items-center justify-between">
				<p className="text-sm font-medium text-zinc-400">
					Realized Profit & Loss
				</p>

				<span className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400">
					All time
				</span>
			</div>

			<div className="mt-4">
				<h2 className="text-5xl font-semibold tracking-tight text-red-400">
					-$0.61
				</h2>

				<div className="mt-3 flex items-center gap-3">
					<span className="rounded-md bg-red-500/10 px-2 py-1 text-xs font-medium text-red-400">
						↓ 6.05%
					</span>

					<span className="text-xs text-zinc-500">On closed positions</span>
				</div>
			</div>

			<PortfolioPnLChart chartData={chartData} />

			<div className="mt-6 grid grid-cols-2 divide-x divide-zinc-800 border-t border-zinc-800 pt-5">
				<div>
					<p className="text-xs text-zinc-500">Realized P&L</p>

					<p className="mt-2 text-xl font-semibold text-red-400">-$0.61</p>
				</div>

				<div className="pl-6">
					<p className="text-xs text-zinc-500">Unrealized P&L</p>

					<p className="mt-2 text-xl font-semibold text-white">—</p>

					<p className="mt-1 text-xs text-zinc-600">No active holdings</p>
				</div>
			</div>
		</section>
	);
};

export default PortfolioPnL;
