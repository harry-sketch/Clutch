const MarketHeader = () => {
	return (
		<div className="mb-6">
			<div className="mb-4 flex flex-wrap items-center gap-3">
				<span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
					Active Market
				</span>

				<span className="text-xs text-zinc-500">AI-generated prediction</span>

				<span className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400">
					Solana Devnet
				</span>
			</div>

			<h1 className="max-w-4xl text-2xl font-semibold sm:text-3xl">
				Will the player win the next match before the market expires?
			</h1>

			<p className="mt-3 text-sm text-zinc-400">Ends in 12m 34s</p>
		</div>
	);
};

export default MarketHeader;
