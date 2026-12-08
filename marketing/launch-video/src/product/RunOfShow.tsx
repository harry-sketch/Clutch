/**
 * Static copy of apps/web/src/app/_components/market/RunOfShow.tsx.
 */
const ROWS = [
	{ key: "open", offset: "0:00", label: "Trading open" },
	{ key: "close", offset: "9:00", label: "Trading closed" },
	{ key: "checkpoint", offset: "10:00", label: "Checkpoint viewer count read" },
	{ key: "result", offset: "~11:30", label: "Final result & payout" },
];

export const RunOfShow: React.FC<{ current: number; resolved?: boolean }> = ({
	current,
	resolved,
}) => (
	<section className="flex flex-col">
		<h2 className="text-muted m-0 pb-2 text-sm font-bold tracking-[0.2em] uppercase">
			Run of show
		</h2>
		<ol className="m-0 flex flex-col p-0">
			{ROWS.map((row, index) => {
				const isCurrent = index === current;
				const isPast = index < current;
				return (
					<li
						className="border-line flex items-center justify-between gap-4 border-t py-2.5 text-base font-semibold"
						key={row.key}
					>
						<span
							className={`tabular-nums ${isCurrent ? "text-accent" : isPast ? "text-muted" : "text-white"}`}
						>
							{isCurrent ? <>● {resolved ? "FINAL" : "NOW"}</> : row.offset}
						</span>
						<span
							className={`text-right ${isCurrent ? "text-white" : "text-muted"}`}
						>
							{row.label}
						</span>
					</li>
				);
			})}
		</ol>
	</section>
);
