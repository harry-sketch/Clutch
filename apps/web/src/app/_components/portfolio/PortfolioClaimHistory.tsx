"use client";

import { usePortfolioClaimHistory } from "../../_hooks/usePortfolioClaimHistory";

const PortfolioClaimHistory = () => {
	const { claims, totalClaims, isLoading, isError, isConnected, refetch } =
		usePortfolioClaimHistory();

	return (
		<section className="mt-10">
			<div className="mb-5 flex items-center justify-between">
				<div>
					<h2 className="text-xl font-semibold text-white">Claim history</h2>

					<p className="mt-1 text-sm text-zinc-500">
						Track your successfully claimed winnings.
					</p>
				</div>

				<span className="rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-400">
					{isLoading || isError || !isConnected ? "—" : `${totalClaims} claims`}
				</span>
			</div>

			{isLoading ? (
				<div className="h-40 animate-pulse rounded-xl bg-zinc-900" />
			) : !isConnected ? (
				<div className="rounded-xl border border-zinc-800 p-10 text-center text-sm text-zinc-400">
					Connect your wallet to view claim history.
				</div>
			) : isError ? (
				<div className="rounded-xl border border-zinc-800 p-10 text-center">
					<p className="text-sm text-red-400">Unable to load claim history.</p>

					<button
						className="mt-4 cursor-pointer rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300"
						onClick={() => void refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			) : claims.length === 0 ? (
				<div className="rounded-xl border border-zinc-800 p-10 text-center">
					<p className="font-medium text-white">No claims yet</p>

					<p className="mt-2 text-sm text-zinc-500">
						Your claimed winnings will appear here.
					</p>
				</div>
			) : (
				<div className="overflow-x-auto rounded-xl border border-zinc-800">
					<table className="w-full text-left text-sm whitespace-nowrap">
						<thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs text-zinc-400">
							<tr>
								<th className="px-5 py-4">Type</th>
								<th className="px-5 py-4">Outcome</th>
								<th className="px-5 py-4">Redeemed shares</th>
								<th className="px-5 py-4">Amount received</th>
								<th className="px-5 py-4">Date</th>
								<th className="px-5 py-4">Transaction</th>
							</tr>
						</thead>

						<tbody className="divide-y divide-zinc-800">
							{claims.map((claim) => (
								<tr key={claim.id}>
									<td className="px-5 py-4">
										<span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-400">
											CLAIM
										</span>
									</td>

									<td className="px-5 py-4 text-white">{claim.side}</td>

									<td className="px-5 py-4 text-zinc-300">
										{claim.winningTokensBurned.toFixed(6)}
									</td>

									<td className="px-5 py-4 font-medium text-emerald-400">
										+{claim.amountClaimed.toFixed(2)} USDC
									</td>

									<td className="px-5 py-4 text-zinc-400">
										{new Date(claim.executedAt).toLocaleString("en-IN")}
									</td>

									<td className="px-5 py-4">
										<a
											className="text-blue-400 hover:underline"
											href={`https://explorer.solana.com/tx/${claim.signature}?cluster=devnet`}
											rel="noopener noreferrer"
											target="_blank"
										>
											View transaction ↗
										</a>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	);
};

export default PortfolioClaimHistory;
