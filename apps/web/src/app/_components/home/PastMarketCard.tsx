"use client";

import type { RouterOutputs } from "@web/trpc/react";
import Link from "next/link";
import { FiArrowRight, FiChevronRight } from "react-icons/fi";
import { platformLabels } from "./LiveMarketCard";

export type TPastMarket = RouterOutputs["market"]["getPast"]["items"][number];

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
	dateStyle: "medium",
	timeStyle: "short",
	timeZone: "Asia/Kolkata",
});

const formatTime = (date: Date) => `${timeFormatter.format(date)} IST`;

const clockFormatter = new Intl.DateTimeFormat("en-IN", {
	timeStyle: "short",
	timeZone: "Asia/Kolkata",
});

interface TResult {
	label: string;
	className: string;
	detail: string | null;
}

/**
 * Result badge for a market that is no longer live, from DB state only:
 * settled outcome → approved (settling) → under review → recommendation
 * pending → no recommendation yet (result due).
 */
const getResult = (market: TPastMarket, now: number): TResult => {
	if (market.status === "resolved") {
		const settled = market.resolvedAt
			? `Settled ${formatTime(market.resolvedAt)}`
			: "Settled";

		if (market.outcome === "yes") {
			return {
				label: "Final · Yes",
				className: "bg-yes text-page",
				detail: settled,
			};
		}

		if (market.outcome === "no") {
			return {
				label: "Final · No",
				className: "bg-no text-white",
				detail: settled,
			};
		}

		return {
			label: "Final · Invalid",
			className: "bg-line text-soft",
			detail: settled,
		};
	}

	const resolution = market.resolution;

	if (resolution?.status === "approved") {
		return {
			label: "Settling",
			className: "bg-white text-page",
			detail: "Result approved · paying out on Solana",
		};
	}

	if (
		resolution?.status === "rejected" ||
		resolution?.outcome === "NEEDS_REVIEW"
	) {
		return {
			label: "Under review",
			className: "bg-accent text-page",
			detail: "Evidence is being checked by a reviewer",
		};
	}

	if (resolution) {
		return {
			label: "Result pending",
			className: "bg-line text-soft",
			detail: "Recommendation awaiting approval",
		};
	}

	const dueAt = market.resultDueAt.getTime();

	return {
		label: "Result due",
		className: "bg-line text-soft",
		detail:
			dueAt > now
				? `Expected ~${formatTime(market.resultDueAt)}`
				: "Expected any moment",
	};
};

interface Props {
	market: TPastMarket;
	now: number;
}

const PastMarketCard = ({ market, now }: Props) => {
	const { stream } = market;
	const channel = stream.channelName ?? stream.identifier;
	const streamHref = `/streams/${stream.platform}/${encodeURIComponent(stream.identifier)}`;
	const isViewerMarket = market.marketType === "viewer_count";
	const result = getResult(market, now);

	return (
		<article className="group flex min-w-0 flex-col">
			<div className="flex items-end justify-between gap-2">
				<Link
					aria-label={`Watch ${stream.title ?? channel} on ${platformLabels[stream.platform]}`}
					className={`relative flex min-w-0 items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase transition-opacity before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:opacity-85 ${
						isViewerMarket ? "bg-viewers" : "bg-live"
					}`}
					href={streamHref}
					title={stream.title ?? channel}
				>
					<span className="truncate">{channel}</span>
					<span aria-hidden="true" className="shrink-0">
						· {platformLabels[stream.platform]}
					</span>
					<FiChevronRight aria-hidden="true" className="shrink-0" size={14} />
				</Link>

				<time
					className="text-muted shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase"
					dateTime={market.expiresAt.toISOString()}
					title={`Trading closed ${formatTime(market.expiresAt)}`}
				>
					Closed {clockFormatter.format(market.expiresAt)}
				</time>
			</div>

			<Link
				className="flex flex-col"
				href={`/markets/${market.marketPda}/resolution`}
			>
				<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
					{market.question}
				</h3>

				<span className="bg-surface flex min-h-14 items-center gap-3 px-3 py-2">
					<span
						className={`font-display shrink-0 px-2.5 py-1 text-lg leading-tight uppercase ${result.className}`}
					>
						{result.label}
					</span>

					<span className="text-muted min-w-0 flex-1 text-sm leading-snug">
						{result.detail}
					</span>

					<FiArrowRight
						aria-hidden="true"
						className="text-muted group-hover:text-accent size-4 shrink-0 transition-colors"
					/>
				</span>
			</Link>
		</article>
	);
};

export default PastMarketCard;
