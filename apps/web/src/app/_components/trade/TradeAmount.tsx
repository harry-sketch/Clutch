interface Props {
  tradeType: "buy" | "sell";
  amount: string;
  balance: number | null;
  isBalanceLoading: boolean;
  isBalanceError: boolean;
  setAmount: (amount: string) => void;
}

const PRESET_AMOUNTS = [5, 10, 25, 50];

const TradeAmount = ({
  tradeType,
  setAmount,
  amount,
  balance,
  isBalanceLoading,
  isBalanceError,
}: Props) => {
  const isBuy = tradeType === "buy";
  const unit = isBuy ? "USDC" : "Shares";

  const handleAmountChange = (value: string) => {
    if (
      value === "" ||
      (Number.isFinite(Number(value)) && Number(value) >= 0)
    ) {
      setAmount(value);
    }
  };

  return (
    <div className="mt-7">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-zinc-300">
          {isBuy ? "Amount" : "Shares to sell"}
        </p>

        <div
          aria-live="polite"
          className="flex items-center gap-1 text-xs text-zinc-500"
        >
          <span>Balance:</span>

          {isBalanceLoading ? (
            <span
              aria-label="Loading balance"
              className="h-3 w-20 animate-pulse rounded bg-zinc-800"
            />
          ) : isBalanceError ? (
            <span className="text-red-400">Unavailable</span>
          ) : balance !== null && Number.isFinite(balance) ? (
            <span className="font-medium tabular-nums text-zinc-300">
              {balance.toFixed(2)} {unit}
            </span>
          ) : (
            <span>—</span>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition-colors focus-within:border-emerald-500/50">
        <input
          aria-label={isBuy ? "USDC amount" : "Shares to sell"}
          className="w-full min-w-0 bg-transparent text-3xl font-medium outline-none"
          min={0}
          step="any"
          inputMode="decimal"
          onChange={(e) => handleAmountChange(e.target.value)}
          type="number"
          value={amount}
        />

        <span className="text-sm text-zinc-500">{unit}</span>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {PRESET_AMOUNTS.map((value) => (
          <button
            aria-pressed={Number(amount) === value}
            className={`cursor-pointer rounded-lg border py-2 text-xs transition ${
              Number(amount) === value
                ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                : "border-zinc-800 text-zinc-400 hover:bg-zinc-800"
            }`}
            key={value}
            onClick={() => setAmount(String(value))}
            type="button"
          >
            {isBuy ? "$" : ""}
            {value}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TradeAmount;
