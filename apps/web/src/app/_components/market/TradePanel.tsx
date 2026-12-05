"use client";

import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

interface Props {
  marketPda: string;
}

const TradePanel = ({ marketPda }: Props) => {
  const searchParams = useSearchParams();

  const side = searchParams.get("side");

  const [selectedSide, setSelectedSide] = useState<"yes" | "no">(
    side === "yes" ? "yes" : "no",
  );

  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");

  const [amount, setAmount] = useState("10");

  const { data, isError, isLoading } = useMarketData(marketPda);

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

  const selectedPrice = selectedSide === "yes" ? yesPrice : noPrice;

  return (
    <aside className="min-h-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 lg:overflow-y-auto">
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
            onChange={(e) => setAmount(e.target.value)}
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
          <span className="text-zinc-400">Estimated shares</span>
          <span>15.63</span>
        </div>
      </div>

      {/* Potential Payout */}
      <div className="mt-6 rounded-xl border border-emerald-500/10 bg-emerald-500/5 p-4">
        <p className="text-xs text-zinc-400">Potential payout if YES wins</p>

        <p className="mt-2 text-3xl font-semibold text-emerald-400">$15.63</p>
      </div>

      {/* Wallet */}
      <button
        className="mt-6 w-full cursor-not-allowed rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-zinc-950"
        disabled
        type="button"
      >
        Connect wallet to trade
      </button>

      <p className="mt-3 text-center text-xs text-zinc-500">
        Wallet integration coming soon
      </p>
    </aside>
  );
};

export default TradePanel;
