"use client";

import { MarketCountdown } from "@phix/shared";
import { useTradePanel } from "@web/app/_hooks/useTradePanel";
import ClaimWinnings from "../trade/ClaimWinnigs";
import TradeAction from "../trade/TradeAction";
import TradeAmount from "../trade/TradeAmount";
import TradeQuote from "../trade/TradeQuote";
import TradeSelection from "../trade/TradeSelection";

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
		"min-h-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 lg:overflow-y-auto";

	if (isLoading) {
		return (
			<aside aria-busy="true" className={panelClassName}>
				<div className="animate-pulse space-y-6">
					<div className="h-5 w-28 rounded-md bg-zinc-800" />

					<div className="grid grid-cols-2 gap-3">
						<div className="h-24 rounded-xl bg-zinc-800" />
						<div className="h-24 rounded-xl bg-zinc-800" />
					</div>

					<div className="h-16 rounded-xl bg-zinc-800" />
					<div className="h-10 rounded-xl bg-zinc-800" />

					<div className="space-y-4 border-t border-zinc-800 pt-6">
						<div className="h-4 rounded-md bg-zinc-800" />
						<div className="h-4 rounded-md bg-zinc-800" />
						<div className="h-4 rounded-md bg-zinc-800" />
					</div>

					<div className="h-24 rounded-xl bg-zinc-800" />
					<div className="h-12 rounded-xl bg-zinc-800" />
				</div>
			</aside>
		);
	}

	if (isError || !data || !status) {
		return (
			<aside className={panelClassName}>
				<div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
					<h2 className="text-lg font-semibold">Unable to load market</h2>

					<p className="text-sm text-zinc-400">
						Market information is currently unavailable.
					</p>

					<button
						className="cursor-pointer rounded-lg border border-zinc-700 px-5 py-2 text-sm transition hover:bg-zinc-800"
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
					<span className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-400">
						Trading closed
					</span>

					<h2 className="text-xl font-semibold">Market expired</h2>

					<p className="max-w-64 text-sm leading-relaxed text-zinc-400">
						The trading period has ended. New positions can no longer be opened.
					</p>

					<div className="mt-4 w-full border-t border-zinc-800 pt-5">
						<p className="text-sm text-amber-400">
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
				<span className="text-sm font-medium text-zinc-400">
					Trading ends in
				</span>

				<MarketCountdown expiresAt={new Date(data.expiresAt)} />
			</div>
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
		</aside>
	);
};

export default TradePanel;
