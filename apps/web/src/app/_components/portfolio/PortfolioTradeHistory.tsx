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
				<h2 className="font-display text-2xl leading-tight text-white uppercase">
					Trade history
				</h2>

				<p className="text-muted mt-1 text-sm">
					Your recent confirmed transactions.
				</p>
			</div>

			<div className="bg-surface overflow-hidden">
				{isLoading ? (
					<div className="space-y-4 p-5">
						{["first", "second", "third", "fourth", "fifth"].map((key) => (
							<div className="bg-line h-12 animate-pulse" key={key} />
						))}
					</div>
				) : !isConnected ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6 text-center">
						<p className="font-display text-xl text-white uppercase">
							Connect your wallet
						</p>

						<p className="text-muted mt-2 text-sm">
							Connect your wallet to view your trade history.
						</p>
					</div>
				) : isError && transactions.length === 0 ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6">
						<p className="text-live-ink font-medium">
							Unable to load transactions
						</p>

						<button
							className="border-line-strong text-soft hover:border-accent mt-4 inline-flex min-h-11 cursor-pointer items-center border px-4 text-sm font-bold tracking-wider uppercase"
							onClick={() => void refetch()}
							type="button"
						>
							Try again
						</button>
					</div>
				) : transactions.length === 0 ? (
					<div className="flex min-h-52 flex-col items-center justify-center p-6 text-center">
						<p className="font-display text-xl text-white uppercase">
							No transactions yet
						</p>

						<p className="text-muted mt-2 text-sm">
							Your confirmed trades will appear here.
						</p>
					</div>
				) : (
					<>
						<div className="overflow-x-auto">
							<table className="w-full min-w-162.5 text-left text-sm">
								<thead className="border-line bg-page text-muted border-b text-xs font-bold tracking-[0.14em] uppercase">
									<tr>
										<th className="px-5 py-4 font-medium">Transaction</th>
										<th className="px-5 py-4 font-medium">Side</th>
										<th className="px-5 py-4 font-medium">Shares</th>
										<th className="px-5 py-4 font-medium">Amount</th>
										<th className="px-5 py-4 font-medium">Status</th>
										<th className="px-5 py-4 font-medium">Time</th>
									</tr>
								</thead>

								<tbody className="divide-line divide-y">
									{transactions.map((transaction) => {
										const isSell = transaction.type === "SELL";

										return (
											<tr
												className="hover:bg-surface-2 transition"
												key={transaction.id}
											>
												<td className="px-5 py-5">
													<span className="font-medium text-white">
														{transaction.type}
													</span>

													<p
														className="text-muted mt-1 max-w-48 truncate text-xs"
														title={transaction.question}
													>
														{transaction.question}
													</p>
												</td>

												<td className="px-5 py-5">
													<span
														className={`px-2 py-1 text-xs font-medium ${
															transaction.side === "YES"
																? "bg-yes/15 text-yes-ink"
																: "bg-no/20 text-no-ink"
														}`}
													>
														{transaction.side}
													</span>
												</td>

												<td className="text-soft px-5 py-5 tabular-nums">
													{transaction.shares.toFixed(6)}
												</td>

												<td
													className={`px-5 py-5 font-medium whitespace-nowrap tabular-nums ${
														isSell ? "text-yes-ink" : "text-soft"
													}`}
												>
													{isSell ? "+" : "-"}
													{transaction.amount.toFixed(6)} USDC
												</td>

												<td className="px-5 py-5">
													<span className="text-yes-ink flex items-center gap-2 text-xs">
														<span className="bg-yes h-1.5 w-1.5 rounded-full" />
														Confirmed
													</span>
												</td>

												<td className="text-muted px-5 py-5 text-xs whitespace-nowrap">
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
							<div className="border-line flex items-center justify-center gap-3 border-t p-5">
								<span className="border-line-strong border-t-accent h-4 w-4 animate-spin rounded-full border-2" />

								<p className="text-muted text-xs">
									Loading more transactions...
								</p>
							</div>
						)}

						{/* Pagination error state */}
						{isFetchNextPageError && !isFetchingNextPage && (
							<div className="border-line flex items-center justify-center gap-4 border-t p-5">
								<p className="text-live-ink text-xs">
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
							<div className="border-line border-t p-4 text-center">
								<p className="text-muted text-xs">All transactions loaded</p>
							</div>
						)}
					</>
				)}
			</div>
		</section>
	);
};

export default PortfolioTradeHistory;
