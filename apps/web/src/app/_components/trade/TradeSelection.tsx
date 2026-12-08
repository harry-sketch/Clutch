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

	const verb = tradeType === "buy" ? "Back" : "Sell";

	return (
		<>
			<div className="grid grid-cols-2">
				{(["buy", "sell"] as const).map((type) => (
					<button
						aria-pressed={tradeType === type}
						className={`min-h-11 cursor-pointer text-sm font-bold tracking-[0.14em] uppercase transition ${
							tradeType === type
								? "text-page bg-white"
								: "bg-page text-muted hover:text-white"
						}`}
						key={type}
						onClick={() => setTradeType(type)}
						type="button"
					>
						{type.toUpperCase()}
					</button>
				))}
			</div>

			<div className="mt-4 grid grid-cols-2 gap-2.5">
				{actions.map(({ label, price, side }) => {
					const isSelected = selectedSide === side;

					return (
						<button
							aria-pressed={isSelected}
							className={`flex min-h-16 cursor-pointer flex-col items-start justify-center border-3 px-3 py-2 text-left text-white transition-colors ${
								isSelected
									? `border-accent ${side === "yes" ? "bg-yes" : "bg-no"}`
									: "bg-page hover:bg-surface-2 border-transparent"
							} disabled:cursor-not-allowed disabled:opacity-50`}
							disabled={
								isLoading || isError || price == null || !Number.isFinite(price)
							}
							key={side}
							onClick={() => setSelectedSide(side)}
							type="button"
						>
							<span className="font-display text-2xl leading-none uppercase">
								{verb} {label}
							</span>

							<span
								className={`mt-1 text-[1.2rem] leading-tight font-bold tabular-nums ${
									isSelected
										? "text-white"
										: side === "yes"
											? "text-yes-ink"
											: "text-no-ink"
								}`}
							>
								{isLoading
									? "..."
									: isError || price == null || !Number.isFinite(price)
										? "—"
										: `${(price * 100).toFixed(2)}¢`}
							</span>
						</button>
					);
				})}
			</div>
		</>
	);
};

export default TradeSelection;
