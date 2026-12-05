"use client";

import { useDebounce } from "@web/app/_hooks/useDebounce";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useTradeQuote } from "../../_hooks/useTradeQuote";

interface Props {
  marketPda: string;
}

const TradePanel = ({ marketPda }: Props) => {
  const searchParams = useSearchParams();

  const side = searchParams.get("side");

  const [selectedSide, setSelectedSide] = useState<"yes" | "no">(
    side === "no" ? "no" : "yes",
  );

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");

  const [amount, setAmount] = useState("10");

  const debouncedAmount = useDebounce(amount, 500);

  const { data, isError, isLoading, refetch } = useMarketData(marketPda);

  const isActive = data?.status === "active";

  const yesPrice = data?.yesPrice;
  const noPrice = data?.noPrice;

  const actions = [
    {
      side: "yes" as const,
      label: "Yes",
      price: yesPrice,
    },
    {
      side: "no" as const,
      label: "No",
      price: noPrice,
    },
  ];

  const {
    data: quote,
    isFetching: isQuoteFetching,
    isError: isQuoteError,
  } = useTradeQuote(
    marketPda,
    selectedSide,
    tradeType,
    Number(debouncedAmount),
    isActive && amount === debouncedAmount && !isError,
  );

  const isQuotePending =
    amount !== debouncedAmount || (isQuoteFetching && !quote);

  const validQuote =
    isActive &&
    !isQuotePending &&
    !isQuoteError &&
    amount.trim() !== "" &&
    Number(amount) > 0
      ? quote
      : undefined;

  const potentialPayout =
    tradeType === "buy"
      ? (validQuote?.estimatedShares ?? null)
      : (validQuote?.estimatedUsdc ?? null);

  const selectedPrice = selectedSide === "yes" ? yesPrice : noPrice;

  const panelClassName =
    "min-h-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 lg:overflow-y-auto";

  const status = data?.status;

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
            <p className="text-sm text-amber-400">Awaiting resolution</p>
          </div>
        </div>
      </aside>
    );
  }

  if (status === "resolved") {
    return (
      <aside className={panelClassName}>
        <div className="flex h-full flex-col items-center justify-center gap-4 py-12 text-center">
          <span className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
            Resolved
          </span>

          <h2 className="text-xl font-semibold">Market resolved</h2>

          <p className="max-w-64 text-sm leading-relaxed text-zinc-400">
            This market has been resolved and trading is closed.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className={panelClassName}>
      <div className="flex gap-6 border-b border-zinc-800">
        {(["buy", "sell"] as const).map((type) => (
          <button
            className={`cursor-pointer border-b-2 pb-4 text-sm font-medium capitalize transition ${
              tradeType === type
                ? "border-emerald-400 text-zinc-100"
                : "border-transparent text-zinc-500"
            }`}
            key={type}
            onClick={() => setTradeType(type)}
            type="button"
          >
            {type.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {actions.map(({ label, price, side }) => (
          <button
            aria-pressed={selectedSide === side}
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              selectedSide === side
                ? side === "yes"
                  ? "border-emerald-500 bg-emerald-500/15"
                  : "border-red-500 bg-red-500/15"
                : "border-zinc-800 bg-zinc-900"
            } ${side === "yes" ? "text-emerald-400" : "text-red-400"}`}
            disabled={
              isLoading || isError || price == null || !Number.isFinite(price)
            }
            key={side}
            onClick={() => setSelectedSide(side)}
            type="button"
          >
            <p className="text-sm font-medium">{label}</p>

            <p className="mt-1 text-2xl font-semibold">
              {isLoading
                ? "..."
                : isError || price == null || !Number.isFinite(price)
                  ? "—"
                  : `${(price * 100).toFixed(2)}¢`}
            </p>
          </button>
        ))}
      </div>

      <div className="mt-7">
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-300">
            {tradeType === "buy" ? "Amount" : "Shares to sell"}
          </p>
          <p className="text-xs text-zinc-500">Balance: —</p>
        </div>

        <div className="mt-3 flex items-center rounded-xl border border-zinc-800 bg-zinc-950 p-4">
          <input
            className="w-full min-w-0 bg-transparent text-3xl font-medium outline-none"
            min={0}
            onChange={(e) => {
              const value = e.target.value;

              if (
                value === "" ||
                (Number.isFinite(Number(value)) && Number(value) >= 0)
              ) {
                setAmount(e.target.value);
              }
            }}
            type="number"
            value={amount}
          />

          <span className="text-sm text-zinc-500">
            {tradeType === "buy" ? "USDC" : "Shares"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {[5, 10, 25, 50].map((value) => (
            <button
              className={`cursor-pointer rounded-lg border py-2 text-xs transition ${
                Number(amount) === value
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-800 text-zinc-400 hover:bg-zinc-800"
              }`}
              key={value}
              onClick={() => setAmount(String(value))}
              type="button"
            >
              {tradeType === "buy" ? "$" : ""}
              {value}
            </button>
          ))}
        </div>
      </div>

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

        {isQuoteError && !isQuotePending && Number(amount) > 0 && (
          <p className="mt-2 text-xs text-red-400">
            Unable to calculate trade quote.
          </p>
        )}
      </div>

      {/* Wallet */}
      <button
        className="mt-6 w-full cursor-not-allowed rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-zinc-950"
        disabled
        type="button"
      >
        Connect wallet to trade
      </button>
    </aside>
  );
};

export default TradePanel;
