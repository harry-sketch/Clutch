"use client";

import TradeSelection from "../trade/TradeSelection";
import TradeAmount from "../trade/TradeAmount";
import TradeQuote from "../trade/TradeQuote";
import TradeAction from "../trade/TradeAction";
import { useTradePanel } from "../../_hooks/useTradePanel";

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
      <TradeSelection
        isError={isError}
        isLoading={isLoading}
        setSelectedSide={setSelectedSide}
        setTradeType={setTradeType}
        selectedSide={selectedSide}
        tradeType={tradeType}
        noPrice={noPrice}
        yesPrice={yesPrice}
      />

      <TradeAmount
        isBalanceError={isBalanceError}
        isBalanceLoading={isBalanceLoading}
        amount={amount}
        balance={availableBalance}
        setAmount={setAmount}
        tradeType={tradeType}
      />

      <TradeQuote
        validQuote={validQuote}
        amount={Number(amount)}
        isQuoteError={isQuoteError}
        isQuotePending={isQuotePending}
        isError={isError}
        tradeType={tradeType}
        selectedSide={selectedSide}
        selectedPrice={selectedPrice}
        potentialPayout={potentialPayout}
      />

      <TradeAction
        label={buttonLabel}
        disabled={isTradeDisabled}
        isPending={isPending}
        error={tradeError}
        signature={tradeSignature}
        onClick={handleAction}
      />
    </aside>
  );
};

export default TradePanel;
