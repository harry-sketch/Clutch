"use client";

import { MarketCountdown } from "@phix/shared";
import { useClaimWinnings } from "@web/app/_hooks/useClaimWinnings";
import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { usePortfolioPositions } from "@web/app/_hooks/usePortfolioPositions";
import Link from "next/link";
import { useEffect } from "react";
import { FiArrowRight, FiFileText } from "react-icons/fi";
import PortfolioClaimAction from "./PortfolioClaimAction";

const STATUS_CONFIG = {
	active: {
		label: "Active",
		className: "bg-emerald-500/10 text-emerald-400",
	},
	awaitingResolution: {
		label: "Awaiting resolution",
		className: "bg-amber-500/10 text-amber-400",
	},
	resolved: {
		label: "Resolved",
		className: "bg-blue-500/10 text-blue-400",
	},
	closed: {
		label: "Position closed",
		className: "bg-zinc-800 text-zinc-300",
	},
} as const;

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const formatPnL = (amount: number, decimals = 2) =>
	`${amount < 0 ? "-" : amount > 0 ? "+" : ""}$${Math.abs(amount).toFixed(decimals)}`;

const getPnLColor = (amount: number) =>
	amount === 0
		? "text-zinc-400"
		: amount > 0
			? "text-emerald-400"
			: "text-red-400";

const PortfolioPositions = () => {
	const {
		positions,
		totalPositions,
		isLoading,
		isError,
		isConnected,
		refetch,
	} = usePortfolioPositions();

	const { address, ready } = usePhixWallet();

	const { recoverPendingClaim } = useClaimWinnings();

	useEffect(() => {
		if (!ready || !isConnected || !address) return;

		const recoverClaims = async () => {
			const prefix = `phix:pending-claim:devnet:${address}:`;

			const pendingMarketIds = Object.keys(localStorage)
				.filter((key) => key.startsWith(prefix))
				.map((key) => key.slice(prefix.length))
				.filter(Boolean);

			for (const marketId of pendingMarketIds) {
				try {
					await recoverPendingClaim(marketId);
				} catch (error) {
					console.error("[claim] Pending claim recovery failed", {
						marketId,
						error,
					});
				}
			}
		};

		void recoverClaims();
	}, [ready, isConnected, address, recoverPendingClaim]);

	return (
		<section className="mt-10">
			<div className="mb-5 flex items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-semibold text-white">Your positions</h2>

					<p className="mt-1 text-sm text-zinc-500">
						Monitor your market holdings.
					</p>
				</div>

				<span className="shrink-0 rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-400">
					{isLoading || isError || !isConnected
						? "—"
						: `${totalPositions} ${totalPositions === 1 ? "position" : "positions"}`}
				</span>
			</div>

			{isLoading ? (
				<div className="grid gap-5 lg:grid-cols-2">
					{["first", "second"].map((key) => (
						<div
							className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900"
							key={key}
						/>
					))}
				</div>
			) : !isConnected ? (
				<div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center">
					<p className="font-medium text-white">Connect your wallet</p>

					<p className="mt-2 text-sm text-zinc-500">
						Connect your wallet to view your market positions.
					</p>
				</div>
			) : isError ? (
				<div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center">
					<p className="font-medium text-red-400">Unable to load positions</p>

					<button
						className="mt-4 cursor-pointer rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
						onClick={() => void refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			) : positions.length === 0 ? (
				<div className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-center">
					<p className="font-medium text-white">No positions yet</p>

					<p className="mt-2 max-w-sm text-sm text-zinc-500">
						Your positions will appear here once you start trading on prediction
						markets.
					</p>
				</div>
			) : (
				<div className="grid gap-5 lg:grid-cols-2">
					{positions.map((position) => {
						const status = STATUS_CONFIG[position.status];

						const isClosed = position.status === "closed";
						const isActive = position.status === "active";

						const pnlColor = getPnLColor(position.realizedPnL);

						const holdings = [
							{
								side: "YES" as const,
								data: position.yes,
								averageEntry: position.yesAverageEntry,
								className: "bg-emerald-500/10 text-emerald-400",
							},
							{
								side: "NO" as const,
								data: position.no,
								averageEntry: position.noAverageEntry,
								className: "bg-red-500/10 text-red-400",
							},
						];

						return (
							<article
								className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5"
								key={position.marketId}
							>
								<div className="flex flex-wrap items-center justify-between gap-3">
									<span className="text-xs font-medium text-zinc-500">
										PREDICTION MARKET
									</span>

									<div className="flex flex-wrap items-center gap-2">
										{isActive && (
											<MarketCountdown
												expiresAt={new Date(position.market.expiresAt)}
											/>
										)}

										<span
											className={`rounded-md px-2 py-1 text-xs font-medium ${status.className}`}
										>
											{status.label}
										</span>
									</div>
								</div>

								<h3 className="mt-5 text-lg leading-relaxed font-medium text-white">
									{position.market.question}
								</h3>

								{!isClosed && (
									<p className="mt-2 text-xs text-zinc-500">
										{isActive ? "Expires on" : "Expired on"}{" "}
										{new Date(position.market.expiresAt).toLocaleString(
											"en-IN",
											{
												day: "numeric",
												month: "short",
												year: "numeric",
												hour: "numeric",
												minute: "2-digit",
											},
										)}
									</p>
								)}

								{isClosed ? (
									<>
										<div
											className={`mt-5 rounded-xl border p-4 ${
												position.realizedPnL > 0
													? "border-emerald-500/10 bg-emerald-500/5"
													: position.realizedPnL < 0
														? "border-red-500/10 bg-red-500/5"
														: "border-zinc-800 bg-zinc-900"
											}`}
										>
											<p className="text-xs text-zinc-400">Realized P&L</p>

											<div className="mt-2 flex items-end justify-between gap-3">
												<p
													className={`text-3xl font-semibold tabular-nums ${pnlColor}`}
												>
													{formatPnL(position.realizedPnL)}
												</p>

												{position.realizedReturnPercentage !== null && (
													<span
														className={`rounded-md bg-zinc-900 px-2 py-1 text-xs ${pnlColor}`}
													>
														{position.realizedReturnPercentage > 0 ? "+" : ""}
														{position.realizedReturnPercentage.toFixed(2)}%
													</span>
												)}
											</div>
										</div>

										<div className="mt-5 grid grid-cols-3 gap-3">
											<div>
												<p className="text-xs text-zinc-500">Invested</p>

												<p className="mt-2 font-medium text-white">
													{formatCurrency(position.totalInvested)}
												</p>
											</div>

											<div>
												<p className="text-xs text-zinc-500">Received</p>

												<p className="mt-2 font-medium text-white">
													{formatCurrency(position.totalReceived)}
												</p>
											</div>

											<div>
												<p className="text-xs text-zinc-500">
													Remaining shares
												</p>

												<p className="mt-2 font-medium text-white">
													{position.totalShares}
												</p>
											</div>
										</div>

										<div className="mt-5 space-y-3 border-t border-zinc-800 pt-4">
											{holdings.map(({ side, data }) =>
												data ? (
													<div
														className="flex justify-between text-xs"
														key={side}
													>
														<span className="text-zinc-500">
															{side} realized P&L
														</span>

														<span className={getPnLColor(data.realizedPnL)}>
															{formatPnL(data.realizedPnL, 6)}
														</span>
													</div>
												) : null,
											)}
										</div>
									</>
								) : (
									<>
										<div className="mt-5 space-y-4 border-t border-zinc-800 pt-5">
											{holdings.map(
												({ side, data, averageEntry, className }) => {
													if (!data || data.shares <= 0) {
														return null;
													}

													return (
														<div className="flex items-center gap-3" key={side}>
															<span
																className={`rounded-lg px-3 py-2 text-xs font-semibold ${className}`}
															>
																{side}
															</span>

															<div className="min-w-0 flex-1">
																<p className="text-sm font-medium text-white">
																	{data.shares.toFixed(6)} shares
																</p>

																<p className="mt-1 text-xs text-zinc-500">
																	Avg. entry{" "}
																	{averageEntry === null
																		? "—"
																		: `${(averageEntry * 100).toFixed(2)}¢`}
																</p>
															</div>

															<div className="text-right">
																<p className="text-sm font-medium text-white">
																	{formatCurrency(data.investedCost)}
																</p>

																<p className="mt-1 text-xs text-zinc-500">
																	Invested
																</p>
															</div>
														</div>
													);
												},
											)}
										</div>

										<div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
											<div className="flex items-center justify-between gap-3">
												<div>
													<p className="text-xs text-zinc-400">
														Remaining investment
													</p>

													<p className="mt-1 font-semibold text-white">
														{formatCurrency(position.remainingCost)}
													</p>
												</div>

												<div className="text-right">
													<p className="text-xs text-zinc-400">Realized P&L</p>

													<p className={`mt-1 font-medium ${pnlColor}`}>
														{formatPnL(position.realizedPnL)}
													</p>
												</div>
											</div>

											{!isActive && (
												<p
													className={`mt-4 border-t border-zinc-800 pt-3 text-xs ${
														position.status === "resolved"
															? "text-emerald-400"
															: "text-amber-400"
													}`}
												>
													{position.status === "resolved"
														? "Market settled"
														: "Waiting for the final market outcome"}
												</p>
											)}
										</div>
									</>
								)}

								{position.isClaimable &&
									(position.market.outcome === "yes" ||
										position.market.outcome === "no") && (
										<PortfolioClaimAction
											marketId={position.marketId}
											marketPda={position.market.marketPda}
											outcome={position.market.outcome}
										/>
									)}

								{(position.isClaimable ||
									position.market.status === "resolved") && (
									<Link
										className="mt-5 flex w-full items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/30 hover:text-emerald-400"
										href={`/markets/${position.market.marketPda}/resolution`}
									>
										<FiFileText size={16} />

										<span className="flex-1">View Resolution Evidence</span>

										<FiArrowRight size={16} />
									</Link>
								)}
							</article>
						);
					})}
				</div>
			)}
		</section>
	);
};

export default PortfolioPositions;
