const MarketStats = () => {
	return (
		<div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-6 sm:grid-cols-3">
			<div>
				<p className="text-xs text-zinc-500">Volume</p>
				<p className="mt-2 text-lg font-medium">$1,240</p>
			</div>

			<div>
				<p className="text-xs text-zinc-500">Liquidity</p>
				<p className="mt-2 text-lg font-medium">$850</p>
			</div>

			<div>
				<p className="text-xs text-zinc-500">Market status</p>
				<p className="mt-2 text-lg font-medium text-emerald-400">Active</p>
			</div>
		</div>
	);
};

export default MarketStats;
