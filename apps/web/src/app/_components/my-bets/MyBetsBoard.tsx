"use client";

import type { RouterOutputs } from "@web/trpc/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FiArrowRight } from "react-icons/fi";
import { AwaitingBetCard, LiveBetCard, SettledBetCard } from "./BetCards";

const Section = ({
	id,
	title,
	count,
	dotClassName,
	note,
	noteClassName = "hidden sm:block",
	children,
}: {
	id: string;
	title: string;
	count: number;
	dotClassName: string;
	note: ReactNode;
	noteClassName?: string;
	children: ReactNode;
}) => (
	<section aria-labelledby={`${id}-heading`} className="flex flex-col gap-5">
		<div className="border-line flex items-center justify-between gap-3 border-b pb-3">
			<div className="flex items-center gap-3">
				<span className={`size-2.5 shrink-0 rounded-full ${dotClassName}`} />

				<h2
					className="font-display text-2xl leading-none whitespace-nowrap uppercase sm:text-3xl"
					id={`${id}-heading`}
				>
					{title}
				</h2>

				<span className="bg-line font-display px-2 py-0.5 text-lg leading-tight text-white uppercase tabular-nums">
					{count}
				</span>
			</div>

			<span
				className={`text-muted text-right text-sm font-semibold tracking-[0.12em] uppercase ${noteClassName}`}
			>
				{note}
			</span>
		</div>

		<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
			{children}
		</div>
	</section>
);

const SummaryTile = ({
	label,
	value,
	className = "text-white",
}: {
	label: string;
	value: string;
	className?: string;
}) => (
	<div className="bg-surface flex min-w-0 flex-col gap-1 px-3 py-3 sm:px-4">
		<span className="text-muted truncate text-xs font-bold tracking-[0.1em] uppercase sm:tracking-[0.14em]">
			{label}
		</span>
		<span
			className={`font-display truncate text-2xl leading-none uppercase tabular-nums sm:text-3xl ${className}`}
		>
			{value}
		</span>
	</div>
);

interface Props {
	data: RouterOutputs["portfolio"]["getMyBets"];
	now: number;
}

/** Summary strip plus the Live → Awaiting result → Settled sections. */
const MyBetsBoard = ({ data, now }: Props) => (
	<>
		<div className="grid grid-cols-3 gap-2 sm:gap-3">
			<SummaryTile
				label="In progress"
				value={String(data.summary.inProgress)}
			/>
			<SummaryTile
				label="At stake"
				value={`$${data.summary.atStake.toFixed(2)}`}
			/>
			<SummaryTile
				className={data.summary.claimable > 0 ? "text-accent" : "text-white"}
				label="Claimable"
				value={`$${data.summary.claimable.toFixed(2)}`}
			/>
		</div>

		{data.live.length > 0 && (
			<Section
				count={data.live.length}
				dotClassName="bg-live motion-safe:animate-pulse"
				id="my-live"
				note="Closing soonest first"
				title="Live"
			>
				{data.live.map((bet) => (
					<LiveBetCard bet={bet} key={bet.marketId} now={now} />
				))}
			</Section>
		)}

		{data.awaiting.length > 0 && (
			<Section
				count={data.awaiting.length}
				dotClassName="bg-accent"
				id="my-awaiting"
				note="Next result first"
				title="Awaiting result"
			>
				{data.awaiting.map((bet) => (
					<AwaitingBetCard bet={bet} key={bet.marketId} now={now} />
				))}
			</Section>
		)}

		{data.settled.length > 0 && (
			<Section
				count={data.settledTotal}
				dotClassName="bg-muted"
				id="my-settled"
				note={
					<Link
						className="hover:text-accent flex items-center gap-1 transition-colors"
						href="/portfolio"
					>
						{data.settledTotal > data.settled.length
							? `Latest ${data.settled.length} · Full history`
							: "Full history"}
						<FiArrowRight aria-hidden="true" size={14} />
					</Link>
				}
				noteClassName="block"
				title="Settled"
			>
				{data.settled.map((bet) => (
					<SettledBetCard bet={bet} key={bet.marketId} />
				))}
			</Section>
		)}
	</>
);

export default MyBetsBoard;
