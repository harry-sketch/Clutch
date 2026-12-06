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
      <div className="mt-7 space-y-4 border-t border-zinc-800 pt-6">
        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Selected side</span>
          <span
            className={
              selectedSide === "yes" ? "text-emerald-400" : "text-red-400"
            }
          >
            {selectedSide.toUpperCase()}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Share price</span>

          <span>
            {isError || selectedPrice == null || !Number.isFinite(selectedPrice)
              ? "—"
              : `${(selectedPrice * 100).toFixed(2)}¢`}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">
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

        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Average price</span>
          <span>
            {validQuote
              ? `${(validQuote.averagePrice * 100).toFixed(2)}¢`
              : "—"}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-zinc-400">Trading fee</span>
          <span>{validQuote ? `${validQuote.fee.toFixed(4)} USDC` : "—"}</span>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4">
        <p className="text-xs text-zinc-400">
          {tradeType === "buy"
            ? `Potential payout if ${selectedSide.toUpperCase()} wins`
            : "Estimated amount received"}
        </p>

        {isQuotePending ? (
          <div className="mt-2 h-9 w-28 animate-pulse rounded-md bg-zinc-800" />
        ) : (
          <p className="mt-2 text-3xl font-semibold text-emerald-400">
            {potentialPayout !== null ? `$${potentialPayout.toFixed(2)}` : "—"}
          </p>
        )}

        {isQuoteError && !isQuotePending && amount > 0 && (
          <p className="mt-2 text-xs text-red-400">
            Unable to calculate trade quote.
          </p>
        )}
      </div>
    </>
  );
};

export default TradeQuote;
