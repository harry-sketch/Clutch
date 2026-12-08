import type { useTradeQuote } from "../../_hooks/useTradeQuote";

type ValidQuote = NonNullable<ReturnType<typeof useTradeQuote>["data"]>;

interface Props {
	tradeType: "buy" | "sell";
	selectedPrice: number | null | undefined;
	selectedSide: "yes" | "no";
	potentialPayout: number | null;
	isError: boolean;
	isQuotePending: boolean;
	isQuoteError: boolean;
	amount: number;
	validQuote?: ValidQuote;
}

const TradeQuote = ({
	selectedSide,
	selectedPrice,
	tradeType,
	isError,
	isQuotePending,
	potentialPayout,
	isQuoteError,
	amount,
	validQuote,
}: Props) => {
	return (
		<>
			<div className="border-line mt-5 flex flex-col border-b">
				<div className="border-line flex justify-between gap-3 border-t py-2 text-base tabular-nums">
					<span className="text-muted">Selected side</span>
					<span
						className={
							selectedSide === "yes"
								? "text-yes-ink font-bold"
								: "text-no-ink font-bold"
						}
					>
						{selectedSide.toUpperCase()}
					</span>
				</div>

				<div className="border-line flex justify-between gap-3 border-t py-2 text-base tabular-nums">
					<span className="text-muted">Share price</span>

					<span>
						{isError || selectedPrice == null || !Number.isFinite(selectedPrice)
							? "—"
							: `${(selectedPrice * 100).toFixed(2)}¢`}
					</span>
				</div>

				<div className="border-line flex justify-between gap-3 border-t py-2 text-base tabular-nums">
					<span className="text-muted">
						{tradeType === "buy"
							? "Estimated shares"
							: "Estimated USDC received"}
					</span>

					<span>
						{isQuotePending
							? "Calculating..."
							: tradeType === "buy"
								? (validQuote?.estimatedShares?.toFixed(2) ?? "—")
								: (validQuote?.estimatedUsdc?.toFixed(2) ?? "—")}
					</span>
				</div>

				<div className="border-line flex justify-between gap-3 border-t py-2 text-base tabular-nums">
					<span className="text-muted">Average price</span>
					<span>
						{validQuote
							? `${(validQuote.averagePrice * 100).toFixed(2)}¢`
							: "—"}
					</span>
				</div>

				<div className="border-line flex justify-between gap-3 border-t py-2 text-base tabular-nums">
					<span className="text-muted">Trading fee</span>
					<span>{validQuote ? `${validQuote.fee.toFixed(4)} USDC` : "—"}</span>
				</div>
			</div>

			<div className="bg-page mt-4 p-4">
				<p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					{tradeType === "buy"
						? `Potential payout if ${selectedSide.toUpperCase()} wins`
						: "Estimated amount received"}
				</p>

				{isQuotePending ? (
					<div className="bg-line mt-2 h-10 w-28 animate-pulse" />
				) : (
					<p className="font-display text-accent mt-1 text-4xl leading-tight uppercase tabular-nums">
						{potentialPayout !== null ? `$${potentialPayout.toFixed(2)}` : "—"}
					</p>
				)}

				{isQuoteError && !isQuotePending && amount > 0 && (
					<p className="text-live-ink mt-2 text-sm">
						Unable to calculate trade quote.
					</p>
				)}
			</div>
		</>
	);
};

export default TradeQuote;
