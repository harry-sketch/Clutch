"use client";

import { useEffect, useRef } from "react";
import { useTransactionHistory } from "../../_hooks/useTransactionHistory";

const PortfolioTradeHistory = () => {
	const {
		transactions,
		isLoading,
		isError,
		isConnected,
		hasNextPage,
		fetchNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		refetch,
	} = useTransactionHistory();

	const observerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const element = observerRef.current;

		if (
			!element ||
			!isConnected ||
			isLoading ||
			!hasNextPage ||
			isFetchingNextPage ||
			isFetchNextPageError
		) {
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					void fetchNextPage({ cancelRefetch: false });
				}
			},
			{
				rootMargin: "150px",
				threshold: 0,
			},
		);

		observer.observe(element);

		return () => observer.disconnect();
	}, [
		isConnected,
		isLoading,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
		fetchNextPage,
	]);

	return (
		<section className="mt-10">
			<div className="mb-5">
				<h2 className="text-xl font-semibold text-white">Trade history</h2>

				<p className="mt-1 text-sm text-zinc-500">
					Your recent confirmed transactions.
				</p>
			</div>

			<div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
				{isLoading ? (
					<div className="space-y-4 p-5">
						{["first", "second", "third", "fourth", "fifth"].map((key) => (
							<div
								className="h-12 animate-pulse rounded-lg bg-zinc-900"
								key={key}
							/>
						))}
					</div>
				) : !isConnected ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6 text-center">
						<p className="font-medium text-white">Connect your wallet</p>

						<p className="mt-2 text-sm text-zinc-500">
							Connect your wallet to view your trade history.
						</p>
					</div>
				) : isError && transactions.length === 0 ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6">
						<p className="font-medium text-red-400">
							Unable to load transactions
						</p>

						<button
							className="mt-4 cursor-pointer rounded-lg border border-zinc-800 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
							onClick={() => void refetch()}
							type="button"
						>
							Try again
						</button>
					</div>
				) : transactions.length === 0 ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6 text-center">
						<p className="font-medium text-white">No transactions yet</p>

						<p className="mt-2 text-sm text-zinc-500">
							Your confirmed trades will appear here.
						</p>
					</div>
				) : (
					<>
						<div className="overflow-x-auto">
							<table className="w-full min-w-162.5 text-left text-sm">
								<thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs text-zinc-500">
									<tr>
										<th className="px-5 py-4 font-medium">Transaction</th>
										<th className="px-5 py-4 font-medium">Side</th>
										<th className="px-5 py-4 font-medium">Shares</th>
										<th className="px-5 py-4 font-medium">Amount</th>
										<th className="px-5 py-4 font-medium">Status</th>
										<th className="px-5 py-4 font-medium">Time</th>
									</tr>
								</thead>

								<tbody className="divide-y divide-zinc-800">
									{transactions.map((transaction) => {
										const isSell = transaction.type === "SELL";

										return (
											<tr
												className="transition hover:bg-zinc-900/50"
												key={transaction.id}
											>
												<td className="px-5 py-5">
													<span className="font-medium text-white">
														{transaction.type}
													</span>

													<p
														className="mt-1 max-w-48 truncate text-xs text-zinc-500"
														title={transaction.question}
													>
														{transaction.question}
													</p>
												</td>

												<td className="px-5 py-5">
													<span
														className={`rounded-md px-2 py-1 text-xs font-medium ${
															transaction.side === "YES"
																? "bg-emerald-500/10 text-emerald-400"
																: "bg-red-500/10 text-red-400"
														}`}
													>
														{transaction.side}
													</span>
												</td>

												<td className="px-5 py-5 text-zinc-300 tabular-nums">
													{transaction.shares.toFixed(6)}
												</td>

												<td
													className={`px-5 py-5 font-medium whitespace-nowrap tabular-nums ${
														isSell ? "text-emerald-400" : "text-zinc-300"
													}`}
												>
													{isSell ? "+" : "-"}
													{transaction.amount.toFixed(6)} USDC
												</td>

												<td className="px-5 py-5">
													<span className="flex items-center gap-2 text-xs text-emerald-400">
														<span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
														Confirmed
													</span>
												</td>

												<td className="px-5 py-5 text-xs whitespace-nowrap text-zinc-500">
													{new Date(transaction.executedAt).toLocaleDateString(
														"en-IN",
														{
															day: "numeric",
															month: "short",
															year: "numeric",
														},
													)}

													<p className="mt-1">
														{new Date(
															transaction.executedAt,
														).toLocaleTimeString("en-IN", {
															hour: "2-digit",
															minute: "2-digit",
															hour12: true,
														})}
													</p>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>

						{/* Infinite scroll sentinel */}
						{hasNextPage && <div className="h-1" ref={observerRef} />}

						{/* Pagination loading state */}
						{isFetchingNextPage && (
							<div className="flex items-center justify-center gap-3 border-t border-zinc-800 p-5">
								<span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-700 border-t-white" />

								<p className="text-xs text-zinc-500">
									Loading more transactions...
								</p>
							</div>
						)}

						{/* Pagination error state */}
						{isFetchNextPageError && !isFetchingNextPage && (
							<div className="flex items-center justify-center gap-4 border-t border-zinc-800 p-5">
								<p className="text-xs text-red-400">
									Unable to load more transactions.
								</p>

								<button
									className="cursor-pointer text-xs text-white hover:underline"
									onClick={() => void fetchNextPage()}
									type="button"
								>
									Retry
								</button>
							</div>
						)}

						{/* End of transaction history */}
						{!hasNextPage && !isFetchingNextPage && (
							<div className="border-t border-zinc-800 p-4 text-center">
								<p className="text-xs text-zinc-600">All transactions loaded</p>
							</div>
						)}
					</>
				)}
			</div>
		</section>
	);
};

export default PortfolioTradeHistory;
