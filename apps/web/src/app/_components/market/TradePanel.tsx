const TradePanel = () => {
	return (
		<aside className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 lg:sticky lg:top-20">
			{/* Buy / Sell */}
			<div className="flex gap-6 border-b border-zinc-800">
				<button
					className="border-b-2 border-emerald-400 pb-4 text-sm font-medium"
					disabled
					type="button"
				>
					Buy
				</button>

				<button
					className="border-b-2 border-transparent pb-4 text-sm font-medium text-zinc-500"
					disabled
					type="button"
				>
					Sell
				</button>
			</div>

			{/* YES / NO */}
			<div className="mt-6 grid grid-cols-2 gap-3">
				<button
					className="rounded-xl border border-emerald-500 bg-emerald-500/15 p-4"
					disabled
					type="button"
				>
					<p className="text-sm font-medium text-emerald-400">YES</p>

					<p className="mt-1 text-2xl font-semibold text-emerald-400">64¢</p>
				</button>

				<button
					className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
					disabled
					type="button"
				>
					<p className="text-sm font-medium text-rose-400">NO</p>

					<p className="mt-1 text-2xl font-semibold text-rose-400">36¢</p>
				</button>
			</div>

			{/* Amount */}
			<div className="mt-7">
				<div className="flex items-center justify-between">
					<p className="text-sm text-zinc-300">Amount</p>
					<p className="text-xs text-zinc-500">Balance: —</p>
				</div>

				<div className="mt-3 flex items-center rounded-xl border border-zinc-800 bg-zinc-950 p-4">
					<input
						className="w-full min-w-0 bg-transparent text-3xl font-medium outline-none"
						defaultValue={10}
						readOnly
						type="number"
					/>

					<span className="text-sm text-zinc-500">USDC</span>
				</div>

				<div className="mt-3 grid grid-cols-4 gap-2">
					{[5, 10, 25, 50].map((amount) => (
						<button
							className="rounded-lg border border-zinc-800 py-2 text-xs text-zinc-400"
							disabled
							key={amount}
							type="button"
						>
							${amount}
						</button>
					))}
				</div>
			</div>

			{/* Trade Summary */}
			<div className="mt-7 space-y-4 border-t border-zinc-800 pt-6">
				<div className="flex justify-between text-sm">
					<span className="text-zinc-400">Selected side</span>
					<span className="text-emerald-400">YES</span>
				</div>

				<div className="flex justify-between text-sm">
					<span className="text-zinc-400">Share price</span>
					<span>64¢</span>
				</div>

				<div className="flex justify-between text-sm">
					<span className="text-zinc-400">Estimated shares</span>
					<span>15.63</span>
				</div>
			</div>

			{/* Potential Payout */}
			<div className="mt-6 rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4">
				<p className="text-xs text-zinc-400">Potential payout if YES wins</p>

				<p className="mt-2 text-3xl font-semibold text-emerald-400">$15.63</p>
			</div>

			{/* Wallet */}
			<button
				className="mt-6 w-full cursor-not-allowed rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-zinc-950"
				disabled
				type="button"
			>
				Connect wallet to trade
			</button>

			<p className="mt-3 text-center text-xs text-zinc-500">
				Wallet integration coming soon
			</p>

			<p className="mt-5 text-center text-xs text-zinc-600">
				Demo market · Solana Devnet · Test tokens only
			</p>
		</aside>
	);
};

export default TradePanel;
