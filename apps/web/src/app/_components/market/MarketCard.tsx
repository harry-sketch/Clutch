"use client";

import type { IMarketView } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import OddsBar from "./OddsBar";

interface Props {
	market: IMarketView;
	now: number | null;
	/** Optional lower-third tag (e.g. stream name) shown above the question. */
	tag?: React.ReactNode;
}

const statusTags = {
	active: { label: "Live", className: "bg-live text-white" },
	expired: { label: "Trading closed", className: "bg-line text-soft" },
	resolved: { label: "Resolved", className: "bg-white text-page" },
};

const MarketCard: React.FC<Props> = ({ market, now, tag }) => {
	const { data, isError, isLoading } = useMarketData(market.marketPda);

	const expiresAt =
		data?.endTs != null ? data.endTs * 1000 : market.expiresAt.getTime();

	const remainingSeconds =
		now === null ? null : Math.max(0, Math.ceil((expiresAt - now) / 1000));

	const isResolved = data?.resolved === true || market.status === "resolved";

	const isExpired = remainingSeconds === 0 || market.status === "expired";

	const status = isResolved ? "resolved" : isExpired ? "expired" : "active";

	const remainingTime =
		remainingSeconds === null
			? "--:--"
			: `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(
					remainingSeconds % 60,
				).padStart(2, "0")}`;

	const probability = data?.probability;
	const yesPrice = data?.yesPrice;
	const noPrice = data?.noPrice;

	const hasPrice =
		typeof probability === "number" &&
		Number.isFinite(probability) &&
		typeof yesPrice === "number" &&
		Number.isFinite(yesPrice) &&
		typeof noPrice === "number" &&
		Number.isFinite(noPrice);

	const showPrice = status === "active" && hasPrice && !isError;

	const statusTag = statusTags[status];

	return (
		<article className="group flex shrink-0 flex-col">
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
					{isResolved
						? market.outcome
							? `Result · ${market.outcome}`
							: "Resolved"
						: isExpired
							? "Ended"
							: `Closes ${remainingTime}`}
				</span>
			</div>

			<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
				{market.question}
			</h3>

			{isLoading ? (
				<div className="bg-line h-11 animate-pulse" />
			) : showPrice ? (
				<OddsBar noPrice={noPrice} yesPrice={yesPrice} />
			) : (
				<p className="bg-surface text-muted flex h-11 items-center px-3 text-sm font-bold tracking-wider uppercase">
					{status === "active" ? "Price unavailable" : "Market closed"}
				</p>
			)}

			{status === "active" && (
				<Link
					className="bg-surface hover:bg-accent hover:text-page flex min-h-11 w-full items-center justify-between gap-2 px-3.5 text-sm font-bold tracking-[0.12em] text-white uppercase transition-colors"
					href={`/markets/${market.marketPda}`}
				>
					Trade market
					<FiArrowRight aria-hidden="true" className="size-4" />
				</Link>
			)}
		</article>
	);
};

export default MarketCard;
