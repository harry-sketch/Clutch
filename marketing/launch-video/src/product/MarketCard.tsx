import OddsBar from "./OddsBar";
import { Icon } from "./Product";

/**
 * Static copy of apps/web/src/app/_components/market/MarketCard.tsx.
 */
const statusTags = {
	active: { label: "Live", className: "bg-live text-white" },
	expired: { label: "Trading closed", className: "bg-line text-soft" },
	resolved: { label: "Resolved", className: "bg-white text-page" },
};

export interface MarketCardProps {
	question: string;
	status: "active" | "expired" | "resolved";
	yes: number;
	remaining?: string;
	outcome?: "YES" | "NO";
	tag?: React.ReactNode;
	hover?: boolean;
}

export const MarketCard: React.FC<MarketCardProps> = ({
	question,
	status,
	yes,
	remaining = "09:00",
	outcome,
	tag,
	hover,
}) => {
	const statusTag = statusTags[status];
	return (
		<article className="flex shrink-0 flex-col">
			<div className="flex items-end justify-between gap-2">
				{tag ?? (
					<span
						className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.14em] uppercase ${statusTag.className}`}
					>
						{status === "active" && (
							<span className="size-1.5 rounded-full bg-white" />
						)}
						{statusTag.label}
					</span>
				)}
				<span
					className={`shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase tabular-nums ${
						status === "active" ? "text-accent" : "text-muted"
					}`}
				>
					{status === "resolved"
						? outcome
							? `Result · ${outcome}`
							: "Resolved"
						: status === "expired"
							? "Ended"
							: `Closes ${remaining}`}
				</span>
			</div>

			<h3
				className={`font-display text-page px-3.5 py-3 text-xl leading-tight uppercase ${hover ? "bg-accent" : "bg-white"}`}
			>
				{question}
			</h3>

			{status === "active" ? (
				<OddsBar noPrice={1 - yes} yesPrice={yes} />
			) : (
				<p className="bg-surface text-muted flex h-11 items-center px-3 text-sm font-bold tracking-wider uppercase">
					Market closed
				</p>
			)}

			{status === "active" && (
				<div className="bg-surface flex min-h-11 w-full items-center justify-between gap-2 px-3.5 text-sm font-bold tracking-[0.12em] text-white uppercase">
					Trade market
					<Icon.Arrow size={16} />
				</div>
			)}
		</article>
	);
};

/** The red stream tag LiveMarketCard puts above the question. */
export const StreamTag: React.FC<{ channel: string }> = ({ channel }) => (
	<span className="bg-live relative flex min-w-0 items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase">
		<span className="size-1.5 rounded-full bg-white" />
		<span className="truncate">{channel}</span>
		<span className="shrink-0">· Live</span>
	</span>
);
