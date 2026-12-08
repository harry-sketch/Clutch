"use client";

import type { IMarketView } from "@phix/shared";
import { useEffect, useState } from "react";
import {
	FiAlertTriangle,
	FiBarChart2,
	FiCheckCircle,
	FiClock,
	FiLoader,
} from "react-icons/fi";
import MarketCard from "./MarketCard";

type TMarketTab = "active" | "expired" | "resolved";

const emptyStates = {
	active: {
		icon: FiBarChart2,
		title: "No active markets",
		description:
			"New predictions for this livestream will appear here when available.",
	},
	resolved: {
		icon: FiCheckCircle,
		title: "No resolved markets",
		description:
			"Completed predictions will appear here once their outcomes are confirmed.",
	},
	expired: {
		icon: FiClock,
		title: "No expired markets",
		description:
			"Markets awaiting resolution will appear here after their deadline.",
	},
};

/** Broadcast-style placeholder with the same footprint as a MarketCard. */
const MarketCardSkeleton = () => (
	<div aria-hidden="true" className="flex shrink-0 animate-pulse flex-col">
		<div className="flex items-end justify-between gap-2">
			<div className="bg-line h-7 w-16" />
			<div className="bg-line mb-1 h-4 w-24" />
		</div>
		<div className="flex flex-col gap-2 bg-white/90 px-3.5 py-3">
			<div className="bg-line-strong h-5 w-full" />
			<div className="bg-line-strong h-5 w-3/4" />
		</div>
		<div className="bg-line h-11" />
		<div className="bg-surface h-11" />
	</div>
);

interface Props {
	marketView: IMarketView[];
	/**
	 * Markets are being created for this stream: the Active tab shows
	 * placeholders and this live status line until they arrive.
	 */
	pending?: { label: string } | null;
	/** Market creation failed or gave up (shown in the Active tab). */
	failureMessage?: string | null;
}

/** Placeholders shown while markets are created (one per market a round usually opens). */
const PENDING_CARDS = 2;

const PredictionSidebar: React.FC<Props> = ({
	marketView,
	pending = null,
	failureMessage = null,
}) => {
	const [activeTab, setActiveTab] = useState<TMarketTab>("active");
	const [now, setNow] = useState<number | null>(null);

	const activeMarkets = marketView.filter(
		({ expiresAt, status }) =>
			status === "active" && (now === null || expiresAt.getTime() > now),
	);

	const resolvedMarkets = marketView.filter(
		({ status }) => status === "resolved",
	);

	const expiredMarkets = marketView.filter(
		({ expiresAt, status }) =>
			status !== "resolved" &&
			(status === "expired" || (now !== null && expiresAt.getTime() <= now)),
	);
	const allMarkets = {
		active: activeMarkets,
		expired: expiredMarkets,
		resolved: resolvedMarkets,
	};

	const flteredMarkets = allMarkets[activeTab];

	const EmptyIcon = emptyStates[activeTab].icon;

	// Show the Active tab while markets are being created.
	const isPending = pending !== null;

	useEffect(() => {
		if (isPending) setActiveTab("active");
	}, [isPending]);

	useEffect(() => {
		setNow(Date.now());
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	return (
		<aside className="border-live bg-surface flex h-150 min-h-0 min-w-0 flex-col overflow-hidden border-t-4 lg:h-auto">
			<div className="border-line shrink-0 border-b p-4">
				<h2 className="font-display text-2xl leading-tight uppercase">
					Prediction Markets
				</h2>

				<p className="text-muted text-sm">Predict what happens next.</p>
			</div>

			<div className="border-line grid shrink-0 grid-cols-3 border-b">
				{[
					{ title: "Active", length: activeMarkets.length },
					{ title: "Resolved", length: resolvedMarkets.length },
					{ title: "Expired", length: expiredMarkets.length },
				].map(({ length, title }) => (
					<button
						aria-pressed={title.toLowerCase() === activeTab}
						className={`${title.toLowerCase() === activeTab ? "text-page bg-white" : "bg-page text-muted hover:text-white"} min-h-11 cursor-pointer px-1 text-sm font-bold tracking-[0.12em] uppercase transition`}
						key={title}
						onClick={() => setActiveTab(title.toLowerCase() as TMarketTab)}
						type="button"
					>
						{title}{" "}
						{title === "Active" && pending ? (
							<FiLoader
								aria-label="Creating markets"
								className="inline size-3.5 align-[-2px] motion-safe:animate-spin"
							/>
						) : (
							`(${length})`
						)}
					</button>
				))}
			</div>

			<div className="bg-page flex min-h-0 flex-1 scrollbar-thin [scrollbar-color:#2c3a63_transparent] flex-col gap-6 overflow-y-auto overscroll-contain p-4">
				{activeTab === "active" && failureMessage && !pending && (
					<p
						className="bg-live flex shrink-0 items-start gap-2 p-3 text-sm leading-snug font-semibold text-white"
						role="alert"
					>
						<FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
						{failureMessage}
					</p>
				)}

				{activeTab === "active" && pending ? (
					<>
						<p
							aria-live="polite"
							className="text-accent flex shrink-0 items-center gap-2 text-sm font-bold tracking-[0.12em] uppercase"
							role="status"
						>
							<FiLoader
								aria-hidden="true"
								className="shrink-0 motion-safe:animate-spin"
							/>
							{pending.label}
						</p>

						{activeMarkets.map((market) => (
							<MarketCard key={market.id} market={market} now={now} />
						))}

						{Array.from(
							{ length: Math.max(1, PENDING_CARDS - activeMarkets.length) },
							(_, index) => `pending-${index}`,
						).map((key) => (
							<MarketCardSkeleton key={key} />
						))}
					</>
				) : flteredMarkets.length > 0 ? (
					flteredMarkets.map((market) => (
						<MarketCard key={market.id} market={market} now={now} />
					))
				) : (
					<div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
						<div className="bg-page flex size-14 items-center justify-center">
							<EmptyIcon className="text-accent size-6" />
						</div>

						<h3 className="font-display text-xl leading-tight text-white uppercase">
							{emptyStates[activeTab].title}
						</h3>

						<p className="text-muted max-w-60 text-xs leading-relaxed">
							{emptyStates[activeTab].description}
						</p>
					</div>
				)}
			</div>
		</aside>
	);
};

export default PredictionSidebar;
