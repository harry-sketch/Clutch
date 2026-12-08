"use client";

import { formatAmount, MarketCountdown } from "@phix/shared";
import { useTradePanel } from "@web/app/_hooks/useTradePanel";
import ClaimWinnings from "../trade/ClaimWinnigs";
import TestFunds from "../trade/TestFunds";
import TradeAction from "../trade/TradeAction";
import TradeAmount from "../trade/TradeAmount";
import TradeQuote from "../trade/TradeQuote";
import TradeSelection from "../trade/TradeSelection";
import OddsBar from "./OddsBar";

interface Props {
	marketPda: string;
}

const TradePanel = ({ marketPda }: Props) => {
	const {
		amount,
		isLoading,
		isError,
		data,
		status,
		setSelectedSide,
		setTradeType,
		selectedPrice,
		selectedSide,
		noPrice,
		yesPrice,
		tradeType,
		isBalanceError,
		isBalanceLoading,
		availableBalance,
		isQuoteError,
		isQuotePending,
		potentialPayout,
		refetch,
		setAmount,
		validQuote,
		buttonLabel,
		isTradeDisabled,
		handleAction,
		isPending,
		tradeError,
		tradeSignature,
		noBalance,
		yesBalance,
		isTokenBalanceError,
		isTokenBalanceLoading,
	} = useTradePanel(marketPda);

	const panelClassName =
		"shrink-0 border-t-4 border-accent bg-surface p-4 sm:p-5";

	if (isLoading) {
		return (
			<aside aria-busy="true" className={panelClassName}>
				<div className="animate-pulse space-y-6">
					<div className="bg-line h-5 w-28" />

					<div className="grid grid-cols-2 gap-3">
						<div className="bg-line h-24" />
						<div className="bg-line h-24" />
					</div>

					<div className="bg-line h-16" />
					<div className="bg-line h-10" />

					<div className="border-line space-y-4 border-t pt-6">
						<div className="bg-line h-4" />
						<div className="bg-line h-4" />
						<div className="bg-line h-4" />
					</div>

					<div className="bg-line h-24" />
					<div className="bg-line h-12" />
				</div>
			</aside>
		);
	}

	if (isError || !data || !status) {
		return (
			<aside className={panelClassName}>
				<div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
					<h2 className="font-display text-2xl leading-tight uppercase">
						Unable to load market
					</h2>

					<p className="text-muted text-sm">
						Market information is currently unavailable.
					</p>

					<button
						className="border-line-strong hover:bg-line hover:border-accent inline-flex min-h-11 cursor-pointer items-center justify-center border px-5 py-2 text-sm font-bold tracking-wider uppercase transition"
						onClick={() => void refetch()}
						type="button"
					>
						Try again
					</button>
				</div>
			</aside>
		);
	}

	if (status === "expired") {
		return (
			<aside className={panelClassName}>
				<div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
					<span className="bg-accent text-page px-3 py-1 text-sm font-bold tracking-[0.14em] uppercase">
						Trading closed
					</span>

					<h2 className="font-display text-2xl leading-tight uppercase">
						Market expired
					</h2>

					<p className="text-muted max-w-64 text-sm leading-relaxed">
						The trading period has ended. New positions can no longer be opened.
					</p>

					<div className="border-line mt-4 w-full border-t pt-5">
						<p className="text-accent text-base font-semibold">
							{data.resolutionStage === "needs_review"
								? "Needs review: evidence was insufficient to determine an outcome"
								: data.resolutionStage === "recommended"
									? "Pending approval"
									: data.resolutionStage === "approved"
										? "Awaiting settlement"
										: data.resolutionStage === "rejected"
											? "Recommendation rejected"
											: "Awaiting resolution"}
						</p>
					</div>
				</div>
			</aside>
		);
	}

	if (status === "resolved") {
		return (
			<ClaimWinnings
				className={panelClassName}
				isBalanceError={isTokenBalanceError}
				isBalanceLoading={isTokenBalanceLoading}
				marketId={data.id}
				marketPda={marketPda}
				noBalance={noBalance}
				outcome={data.outcome}
				yesBalance={yesBalance}
			/>
		);
	}

	return (
		<aside className={panelClassName}>
			<div className="mb-4 flex items-center justify-between gap-2">
				<span className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					Trading ends in
				</span>

				<MarketCountdown
					className="font-display text-accent! text-xl! leading-none uppercase"
					expiresAt={new Date(data.expiresAt)}
				/>
			</div>

			{yesPrice != null &&
				noPrice != null &&
				Number.isFinite(yesPrice) &&
				Number.isFinite(noPrice) && (
					<div className="mb-5 flex flex-col gap-1.5">
						<div className="text-muted flex justify-between text-sm font-bold tracking-[0.14em] uppercase">
							<span>Crowd says</span>
							<span className="tabular-nums">
								Liquidity {formatAmount(data.liquidity ?? null)}
							</span>
						</div>

						<OddsBar noPrice={noPrice} size="lg" yesPrice={yesPrice} />
					</div>
				)}
			<TradeSelection
				isError={isError}
				isLoading={isLoading}
				noPrice={noPrice}
				selectedSide={selectedSide}
				setSelectedSide={setSelectedSide}
				setTradeType={setTradeType}
				tradeType={tradeType}
				yesPrice={yesPrice}
			/>

			<TradeAmount
				amount={amount}
				balance={availableBalance}
				isBalanceError={isBalanceError}
				isBalanceLoading={isBalanceLoading}
				setAmount={setAmount}
				tradeType={tradeType}
			/>

			<TradeQuote
				amount={Number(amount)}
				isError={isError}
				isQuoteError={isQuoteError}
				isQuotePending={isQuotePending}
				potentialPayout={potentialPayout}
				selectedPrice={selectedPrice}
				selectedSide={selectedSide}
				tradeType={tradeType}
				validQuote={validQuote}
			/>

			<TradeAction
				disabled={isTradeDisabled}
				error={tradeError}
				isPending={isPending}
				label={buttonLabel}
				onClick={handleAction}
				signature={tradeSignature}
			/>

			{tradeType === "buy" && <TestFunds />}
		</aside>
	);
};

export default TradePanel;
