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
		className: "bg-yes/10 text-yes-ink",
	},
	awaitingResolution: {
		label: "Awaiting resolution",
		className: "bg-accent/10 text-accent",
	},
	resolved: {
		label: "Resolved",
		className: "bg-viewers/20 text-viewers-ink",
	},
	closed: {
		label: "Position closed",
		className: "bg-line text-soft",
	},
} as const;

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const formatPnL = (amount: number, decimals = 2) =>
	`${amount < 0 ? "-" : amount > 0 ? "+" : ""}$${Math.abs(amount).toFixed(decimals)}`;

const getPnLColor = (amount: number) =>
	amount === 0 ? "text-muted" : amount > 0 ? "text-yes-ink" : "text-live-ink";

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
					<h2 className="font-display text-2xl leading-tight text-white uppercase">
						Your positions
					</h2>

					<p className="text-muted mt-1 text-sm">
						Monitor your market holdings.
					</p>
				</div>

				<span className="border-line text-muted shrink-0 border px-3 py-2 text-xs">
					{isLoading || isError || !isConnected
						? "—"
						: `${totalPositions} ${totalPositions === 1 ? "position" : "positions"}`}
				</span>
			</div>

			{isLoading ? (
				<div className="grid gap-5 lg:grid-cols-2">
					{["first", "second"].map((key) => (
						<div className="bg-surface h-80 animate-pulse" key={key} />
					))}
				</div>
			) : !isConnected ? (
				<div className="bg-surface flex min-h-52 flex-col items-center justify-center p-6 text-center">
					<p className="font-display text-xl text-white uppercase">
						Connect your wallet
					</p>

					<p className="text-muted mt-2 text-sm">
						Connect your wallet to view your market positions.
					</p>
				</div>
			) : isError ? (
				<div className="bg-surface flex min-h-52 flex-col items-center justify-center p-6 text-center">
					<p className="text-live-ink font-medium">Unable to load positions</p>

					<button
						className="border-line-strong text-soft hover:bg-line hover:border-accent mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center border px-4 py-2 text-sm font-bold tracking-wider uppercase"
						onClick={() => void refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			) : positions.length === 0 ? (
				<div className="bg-surface flex min-h-52 flex-col items-center justify-center p-6 text-center">
					<p className="font-display text-xl text-white uppercase">
						No positions yet
					</p>

					<p className="text-muted mt-2 max-w-sm text-sm">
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
								className: "bg-yes/15 text-yes-ink",
							},
							{
								side: "NO" as const,
								data: position.no,
								averageEntry: position.noAverageEntry,
								className: "bg-no/20 text-no-ink",
							},
						];

						return (
							<article className="bg-surface p-5" key={position.marketId}>
								<div className="flex flex-wrap items-center justify-between gap-3">
									<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
										PREDICTION MARKET
									</span>

									<div className="flex flex-wrap items-center gap-2">
										{isActive && (
											<MarketCountdown
												expiresAt={new Date(position.market.expiresAt)}
											/>
										)}

										<span
											className={`px-2 py-1 text-xs font-medium ${status.className}`}
										>
											{status.label}
										</span>
									</div>
								</div>

								<h3 className="font-display text-page mt-4 bg-white px-3.5 py-3 text-xl leading-tight uppercase">
									{position.market.question}
								</h3>

								{!isClosed && (
									<p className="text-muted mt-2 text-xs">
										{isActive ? "Trading closes" : "Trading closed"}{" "}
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
											className={`mt-5 border p-4 ${
												position.realizedPnL > 0
													? "border-yes/60 bg-yes/5"
													: position.realizedPnL < 0
														? "border-live/60 bg-live/5"
														: "border-line bg-surface"
											}`}
										>
											<p className="text-muted text-xs">Realized P&L</p>

											<div className="mt-2 flex items-end justify-between gap-3">
												<p
													className={`font-display text-4xl uppercase tabular-nums ${pnlColor}`}
												>
													{formatPnL(position.realizedPnL)}
												</p>

												{position.realizedReturnPercentage !== null && (
													<span
														className={`bg-page px-2 py-1 text-xs ${pnlColor}`}
													>
														{position.realizedReturnPercentage > 0 ? "+" : ""}
														{position.realizedReturnPercentage.toFixed(2)}%
													</span>
												)}
											</div>
										</div>

										<div className="mt-5 grid grid-cols-3 gap-3">
											<div>
												<p className="text-muted text-xs">Invested</p>

												<p className="mt-2 font-medium text-white">
													{formatCurrency(position.totalInvested)}
												</p>
											</div>

											<div>
												<p className="text-muted text-xs">Received</p>

												<p className="mt-2 font-medium text-white">
													{formatCurrency(position.totalReceived)}
												</p>
											</div>

											<div>
												<p className="text-muted text-xs">Remaining shares</p>

												<p className="mt-2 font-medium text-white">
													{position.totalShares}
												</p>
											</div>
										</div>

										<div className="border-line mt-5 space-y-3 border-t pt-4">
											{holdings.map(({ side, data }) =>
												data ? (
													<div
														className="flex justify-between text-xs"
														key={side}
													>
														<span className="text-muted">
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
										<div className="border-line mt-5 space-y-4 border-t pt-5">
											{holdings.map(
												({ side, data, averageEntry, className }) => {
													if (!data || data.shares <= 0) {
														return null;
													}

													return (
														<div className="flex items-center gap-3" key={side}>
															<span
																className={`px-3 py-2 text-xs font-semibold ${className}`}
															>
																{side}
															</span>

															<div className="min-w-0 flex-1">
																<p className="text-sm font-medium text-white">
																	{data.shares.toFixed(6)} shares
																</p>

																<p className="text-muted mt-1 text-xs">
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

																<p className="text-muted mt-1 text-xs">
																	Invested
																</p>
															</div>
														</div>
													);
												},
											)}
										</div>

										<div className="bg-page mt-6 p-4">
											<div className="flex items-center justify-between gap-3">
												<div>
													<p className="text-muted text-xs">
														Remaining investment
													</p>

													<p className="mt-1 font-semibold text-white">
														{formatCurrency(position.remainingCost)}
													</p>
												</div>

												<div className="text-right">
													<p className="text-muted text-xs">Realized P&L</p>

													<p className={`mt-1 font-medium ${pnlColor}`}>
														{formatPnL(position.realizedPnL)}
													</p>
												</div>
											</div>

											{!isActive && (
												<p
													className={`border-line mt-4 border-t pt-3 text-xs ${
														position.status === "resolved"
															? "text-yes-ink"
															: "text-accent"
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
										className="bg-page text-soft hover:text-accent mt-5 flex min-h-11 w-full items-center gap-2 px-4 py-3 text-sm font-bold tracking-wider uppercase transition"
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
