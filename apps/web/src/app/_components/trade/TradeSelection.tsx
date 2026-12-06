interface Props {
  tradeType: "buy" | "sell";
  selectedSide: "yes" | "no";
  yesPrice?: number | null;
  noPrice?: number | null;
  isLoading: boolean;
  isError: boolean;
  setTradeType: (type: "buy" | "sell") => void;
  setSelectedSide: (side: "yes" | "no") => void;
}

const TradeSelection = ({
  tradeType,
  selectedSide,
  yesPrice,
  noPrice,
  isLoading,
  isError,
  setTradeType,
  setSelectedSide,
}: Props) => {
  const actions = [
    { side: "yes" as const, label: "Yes", price: yesPrice },
    { side: "no" as const, label: "No", price: noPrice },
  ];

  return (
    <>
      <div className="flex gap-6 border-b border-zinc-800">
        {(["buy", "sell"] as const).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={tradeType === type}
            onClick={() => setTradeType(type)}
            className={`cursor-pointer border-b-2 pb-4 text-sm font-medium transition ${
              tradeType === type
                ? "border-emerald-400 text-zinc-100"
                : "border-transparent text-zinc-500"
            }`}
          >
            {type.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {actions.map(({ label, price, side }) => (
          <button
            key={side}
            type="button"
            aria-pressed={selectedSide === side}
            onClick={() => setSelectedSide(side)}
            disabled={
              isLoading || isError || price == null || !Number.isFinite(price)
            }
            className={`cursor-pointer rounded-xl border p-4 transition-all ${
              selectedSide === side
                ? side === "yes"
                  ? "border-emerald-500 bg-emerald-500/15"
                  : "border-red-500 bg-red-500/15"
                : "border-zinc-800 bg-zinc-900"
            } ${
              side === "yes" ? "text-emerald-400" : "text-red-400"
            } disabled:cursor-not-allowed disabled:opacity-50`}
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
    </>
  );
};

export default TradeSelection;
