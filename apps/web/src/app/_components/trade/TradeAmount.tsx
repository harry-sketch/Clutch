interface Props {
	tradeType: "buy" | "sell";
	amount: string;
	balance: number | null;
	isBalanceLoading: boolean;
	isBalanceError: boolean;
	setAmount: (amount: string) => void;
}

const BUY_PRESETS = [5, 10, 25, 50];
const SELL_PRESETS = [25, 50, 75, 100];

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

	const hasValidBalance =
		balance !== null && Number.isFinite(balance) && balance >= 0;

	const balanceRaw = hasValidBalance ? Math.round(balance * 1_000_000) : 0;

	const presets = isBuy
		? BUY_PRESETS.map((value) => ({
				label: `$${value}`,
				value,
			}))
		: SELL_PRESETS.map((percentage) => ({
				label: percentage === 100 ? "MAX" : `${percentage}%`,
				value: Math.floor((balanceRaw * percentage) / 100) / 1_000_000,
			}));

	const handleAmountChange = (value: string) => {
		if (
			value === "" ||
			(Number.isFinite(Number(value)) && Number(value) >= 0)
		) {
			setAmount(value);
		}
	};

	return (
		<div className="mt-5">
			<div className="flex items-center justify-between gap-2">
				<p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					{isBuy ? "Stake" : "Shares to sell"}
				</p>

				<div
					aria-live="polite"
					className="text-muted flex items-center gap-1 text-sm"
				>
					<span>Balance:</span>

					{isBalanceLoading ? (
						<span className="bg-line h-3 w-20 animate-pulse" />
					) : isBalanceError ? (
						<span className="text-live-ink">Unavailable</span>
					) : hasValidBalance ? (
						<span className="font-semibold text-white tabular-nums">
							{balance.toFixed(isBuy ? 2 : 6)} {unit}
						</span>
					) : (
						<span>—</span>
					)}
				</div>
			</div>

			<div className="bg-page focus-within:border-accent mt-2 flex items-center gap-3 border-2 border-transparent px-4 py-3 transition-colors">
				<input
					aria-label={isBuy ? "USDC amount" : "Shares to sell"}
					className="font-display w-full min-w-0 appearance-none bg-transparent text-4xl leading-tight uppercase tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
					inputMode="decimal"
					min={0}
					onChange={(e) => handleAmountChange(e.target.value)}
					step="any"
					type="number"
					value={amount}
				/>

				<span className="text-muted text-base font-bold tracking-wider uppercase">
					{unit}
				</span>
			</div>

			<div className="mt-2 grid grid-cols-4 gap-1.5">
				{presets.map(({ label, value }) => {
					const disabled =
						!isBuy &&
						(isBalanceLoading ||
							isBalanceError ||
							!hasValidBalance ||
							value <= 0);

					const isSelected =
						!disabled && amount !== "" && Number(amount) === value;

					return (
						<button
							aria-pressed={isSelected}
							className={`min-h-11 cursor-pointer border-2 text-sm font-bold tracking-wider transition disabled:cursor-not-allowed disabled:opacity-40 ${
								isSelected
									? "border-accent bg-accent text-page"
									: "bg-page text-soft hover:border-line-strong border-transparent"
							}`}
							disabled={disabled}
							key={label}
							onClick={() => setAmount(String(value))}
							type="button"
						>
							{label}
						</button>
					);
				})}
			</div>
		</div>
	);
};

export default TradeAmount;
