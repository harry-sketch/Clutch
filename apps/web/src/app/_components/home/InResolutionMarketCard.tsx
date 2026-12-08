"use client";

import { formatMarketQuestion } from "@phix/shared";
import type { RouterOutputs } from "@web/trpc/react";
import Link from "next/link";
import { FiArrowRight, FiChevronRight } from "react-icons/fi";
import { platformLabels } from "./LiveMarketCard";

export type TInResolutionMarket =
	RouterOutputs["market"]["getInResolution"][number];

const marketTypeLabels: Record<TInResolutionMarket["marketType"], string> = {
	legacy: "Standard",
	visual_checkpoint: "Visual checkpoint",
	viewer_count: "Viewer count",
};

/** mm:ss, or h:mm:ss once the wait is an hour or more. */
export const formatCountdown = (ms: number) => {
	const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const ss = String(seconds).padStart(2, "0");

	if (hours > 0) {
		return `${hours}:${String(minutes).padStart(2, "0")}:${ss}`;
	}

	return `${String(minutes).padStart(2, "0")}:${ss}`;
};

export interface TStatus {
	label: string;
	className: string;
	detail: string;
}

/**
 * Where a closed, unresolved market is in its resolution, from DB state and
 * the display-only `resultDueAt` estimate:
 * checkpoint pending → result due → under review (flagged or overdue).
 */
export const getStatus = (
	market: Pick<
		TInResolutionMarket,
		"marketType" | "observeAt" | "resolution" | "resultDueAt"
	>,
	now: number,
): TStatus => {
	const { resolution } = market;
	const isCheckpointMarket = market.marketType !== "legacy";
	const observeAt = market.observeAt?.getTime() ?? null;

	if (isCheckpointMarket && observeAt !== null && now < observeAt) {
		return {
			label: `Checkpoint in ${formatCountdown(observeAt - now)}`,
			className: "bg-accent text-page",
			detail:
				market.marketType === "viewer_count"
					? "Trading closed · viewer count read at the checkpoint"
					: "Trading closed · frame captured at the checkpoint",
		};
	}

	if (
		resolution?.outcome === "NEEDS_REVIEW" ||
		resolution?.status === "rejected"
	) {
		return {
			label: "Under review",
			className: "border-accent text-accent border",
			detail: "Evidence is being checked by a reviewer",
		};
	}

	if (resolution?.status === "approved") {
		return {
			label: "Settling",
			className: "bg-white text-page",
			detail: "Result approved · paying out on Solana",
		};
	}

	const dueAt = market.resultDueAt.getTime();

	if (now < dueAt) {
		return {
			label: `Result due ~${formatCountdown(dueAt - now)}`,
			className: "bg-accent text-page",
			detail: isCheckpointMarket
				? "Checkpoint captured · result being prepared"
				: "Trading closed · result being prepared",
		};
	}

	return {
		label: "Under review",
		className: "border-accent text-accent border",
		detail: "Taking a little longer than expected",
	};
};

interface Props {
	market: TInResolutionMarket;
	now: number;
}

const InResolutionMarketCard = ({ market, now }: Props) => {
	const { stream } = market;
	const channel = stream.channelName ?? stream.identifier;
	const streamHref = `/streams/${stream.platform}/${encodeURIComponent(stream.identifier)}`;
	const isViewerMarket = market.marketType === "viewer_count";
	const status = getStatus(market, now);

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

				<span className="text-muted shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase">
					{marketTypeLabels[market.marketType]}
				</span>
			</div>

			<Link
				className="flex flex-col"
				href={`/markets/${market.marketPda}/resolution`}
			>
				<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
					{formatMarketQuestion(market.question)}
				</h3>

				<span className="bg-surface border-accent flex min-h-14 items-center gap-3 border-l-4 px-3 py-2">
					<span
						className={`font-display shrink-0 px-2.5 py-1 text-lg leading-tight uppercase tabular-nums ${status.className}`}
					>
						{status.label}
					</span>

					<span className="text-muted min-w-0 flex-1 text-sm leading-snug">
						{status.detail}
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

export default InResolutionMarketCard;
