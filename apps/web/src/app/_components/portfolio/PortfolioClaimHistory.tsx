"use client";

import { usePortfolioClaimHistory } from "../../_hooks/usePortfolioClaimHistory";

const PortfolioClaimHistory = () => {
	const { claims, totalClaims, isLoading, isError, isConnected, refetch } =
		usePortfolioClaimHistory();

	return (
		<section className="mt-10">
			<div className="mb-5 flex items-center justify-between">
				<div>
					<h2 className="font-display text-2xl leading-tight text-white uppercase">
						Claim history
					</h2>

					<p className="text-muted mt-1 text-sm">
						Track your successfully claimed winnings.
					</p>
				</div>

				<span className="border-line text-muted border px-3 py-2 text-xs">
					{isLoading || isError || !isConnected ? "—" : `${totalClaims} claims`}
				</span>
			</div>

			{isLoading ? (
				<div className="bg-surface h-40 animate-pulse" />
			) : !isConnected ? (
				<div className="bg-surface text-muted p-10 text-center text-sm">
					Connect your wallet to view claim history.
				</div>
			) : isError ? (
				<div className="bg-surface p-10 text-center">
					<p className="text-live-ink text-sm">Unable to load claim history.</p>

					<button
						className="border-line-strong text-soft hover:border-accent mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center border px-4 py-2 text-sm font-bold tracking-wider uppercase"
						onClick={() => void refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			) : claims.length === 0 ? (
				<div className="bg-surface p-10 text-center">
					<p className="font-display text-xl text-white uppercase">
						No claims yet
					</p>

					<p className="text-muted mt-2 text-sm">
						Your claimed winnings will appear here.
					</p>
				</div>
			) : (
				<div className="bg-surface overflow-x-auto">
					<table className="w-full text-left text-sm whitespace-nowrap">
						<thead className="border-line bg-page text-muted border-b text-xs font-bold tracking-[0.14em] uppercase">
							<tr>
								<th className="px-5 py-4">Type</th>
								<th className="px-5 py-4">Outcome</th>
								<th className="px-5 py-4">Redeemed shares</th>
								<th className="px-5 py-4">Amount received</th>
								<th className="px-5 py-4">Date</th>
								<th className="px-5 py-4">Transaction</th>
							</tr>
						</thead>

						<tbody className="divide-line divide-y">
							{claims.map((claim) => (
								<tr key={claim.id}>
									<td className="px-5 py-4">
										<span className="bg-yes/10 text-yes-ink px-2 py-1 text-xs font-medium">
											CLAIM
										</span>
									</td>

									<td className="px-5 py-4 text-white">{claim.side}</td>

									<td className="text-soft px-5 py-4">
										{claim.winningTokensBurned.toFixed(6)}
									</td>

									<td className="text-yes-ink px-5 py-4 font-medium">
										+{claim.amountClaimed.toFixed(2)} USDC
									</td>

									<td className="text-muted px-5 py-4">
										{new Date(claim.executedAt).toLocaleString("en-IN")}
									</td>

									<td className="px-5 py-4">
										<a
											className="text-viewers-ink hover:underline"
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
