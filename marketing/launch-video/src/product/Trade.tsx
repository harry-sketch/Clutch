/**
 * Static copies of apps/web/src/app/_components/trade/TradeSelection.tsx and
 * TradeAction.tsx, inside the TradePanel shell.
 */
export const TradeBox: React.FC<{
	yes: number;
	selected: "yes" | "no";
	amount: string;
	payout: string;
	buttonLabel: string;
	pressed?: number;
}> = ({ yes, selected, amount, payout, buttonLabel, pressed = 0 }) => {
	const actions = [
		{ side: "yes" as const, label: "Yes", price: yes },
		{ side: "no" as const, label: "No", price: 1 - yes },
	];
	return (
		<aside className="border-accent bg-surface shrink-0 border-t-4 p-5">
			<div className="grid grid-cols-2">
				<span className="text-page flex min-h-11 items-center justify-center bg-white text-sm font-bold tracking-[0.14em] uppercase">
					BUY
				</span>
				<span className="bg-page text-muted flex min-h-11 items-center justify-center text-sm font-bold tracking-[0.14em] uppercase">
					SELL
				</span>
			</div>
			<div className="mt-4 grid grid-cols-2 gap-2.5">
				{actions.map(({ label, price, side }) => {
					const isSelected = selected === side;
					return (
						<div
							className={`flex min-h-16 flex-col items-start justify-center border-3 px-3 py-2 text-left text-white ${
								isSelected
									? `border-accent ${side === "yes" ? "bg-yes" : "bg-no"}`
									: "bg-page border-transparent"
							}`}
							key={side}
						>
							<span className="font-display text-2xl leading-none uppercase">
								Back {label}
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
								{(price * 100).toFixed(2)}¢
							</span>
						</div>
					);
				})}
			</div>
			<div className="bg-page mt-4 flex items-center justify-between px-4 py-3">
				<span className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					Amount
				</span>
				<span className="font-display text-2xl tabular-nums">
					{amount} USDC
				</span>
			</div>
			<div className="border-line mt-4 flex items-center justify-between border-t pt-4">
				<span className="text-muted text-sm">Potential payout</span>
				<span className="font-display text-yes-ink text-xl tabular-nums">
					{payout} USDC
				</span>
			</div>
			<div className="mt-4 flex flex-col gap-3">
				<div
					className="bg-accent text-page flex min-h-14 w-full items-center justify-center gap-2 px-4 text-lg font-bold tracking-[0.12em] uppercase"
					style={{
						transform: `scale(${1 - pressed * 0.06})`,
						backgroundColor: pressed > 0.5 ? "#ffffff" : undefined,
					}}
				>
					{buttonLabel}
				</div>
			</div>
		</aside>
	);
};
