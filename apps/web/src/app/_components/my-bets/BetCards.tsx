"use client";

import { formatMarketQuestion } from "@phix/shared";
import PortfolioClaimAction from "@web/app/_components/portfolio/PortfolioClaimAction";
import type { RouterOutputs } from "@web/trpc/react";
import Link from "next/link";
import { FiArrowRight, FiCheckCircle, FiChevronRight } from "react-icons/fi";
import { formatCountdown, getStatus } from "../home/InResolutionMarketCard";
import { platformLabels } from "../home/LiveMarketCard";

type TMyBets = RouterOutputs["portfolio"]["getMyBets"];
export type TLiveBet = TMyBets["live"][number];
export type TAwaitingBet = TMyBets["awaiting"][number];
export type TSettledBet = TMyBets["settled"][number];

const formatUsd = (amount: number) => `$${amount.toFixed(2)}`;

const formatSigned = (amount: number) =>
	`${amount < 0 ? "-" : amount > 0 ? "+" : ""}$${Math.abs(amount).toFixed(2)}`;

const signedColor = (amount: number) =>
	Math.abs(amount) < 0.005
		? "text-muted"
		: amount > 0
			? "text-yes-ink"
			: "text-live-ink";

const formatShares = (shares: number) =>
	shares >= 100 ? shares.toFixed(0) : shares.toFixed(2);

const SideChip = ({ side }: { side: "YES" | "NO" }) => (
	<span
		className={`font-display shrink-0 px-2 py-0.5 text-lg leading-tight text-white uppercase ${
			side === "YES" ? "bg-yes" : "bg-no"
		}`}
	>
		{side}
	</span>
);

const StreamTag = ({
	stream,
	marketType,
}: {
	stream: TLiveBet["stream"];
	marketType: TLiveBet["marketType"];
}) => {
	const channel = stream.channelName ?? stream.identifier;
	const href = `/streams/${stream.platform}/${encodeURIComponent(stream.identifier)}`;

	return (
		<Link
			aria-label={`Watch ${stream.title ?? channel} on ${platformLabels[stream.platform]}`}
			className={`relative flex min-w-0 items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase transition-opacity before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] hover:opacity-85 ${
				marketType === "viewer_count" ? "bg-viewers" : "bg-live"
			}`}
			href={href}
			title={stream.title ?? channel}
		>
			<span className="truncate">{channel}</span>
			<span aria-hidden="true" className="shrink-0">
				· {platformLabels[stream.platform]}
			</span>
			<FiChevronRight aria-hidden="true" className="shrink-0" size={14} />
		</Link>
	);
};

const Stat = ({
	label,
	value,
	className = "text-white",
}: {
	label: string;
	value: string;
	className?: string;
}) => (
	<span className="flex min-w-0 flex-col">
		<span className="text-muted text-xs font-bold tracking-[0.12em] uppercase">
			{label}
		</span>
		<span
			className={`font-display text-lg leading-tight uppercase tabular-nums ${className}`}
		>
			{value}
		</span>
	</span>
);

export const LiveBetCard = ({ bet, now }: { bet: TLiveBet; now: number }) => {
	const msLeft = bet.expiresAt.getTime() - now;
	const pnl = bet.value === null ? null : bet.value - bet.stake;

	return (
		<article className="group flex min-w-0 flex-col">
			<div className="flex items-end justify-between gap-2">
				<StreamTag marketType={bet.marketType} stream={bet.stream} />

				<span className="text-accent shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase tabular-nums">
					{msLeft > 0 ? `Closes in ${formatCountdown(msLeft)}` : "Closing…"}
				</span>
			</div>

			<Link className="flex flex-col" href={`/markets/${bet.marketPda}`}>
				<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
					{formatMarketQuestion(bet.question)}
				</h3>

				<span className="bg-surface border-live flex flex-col gap-3 border-l-4 px-3 py-3">
					{bet.holdings.map((holding) => (
						<span className="flex items-center gap-3" key={holding.side}>
							<SideChip side={holding.side} />

							<span className="grid min-w-0 flex-1 grid-cols-3 gap-2">
								<Stat label="Shares" value={formatShares(holding.shares)} />
								<Stat label="Cost" value={formatUsd(holding.cost)} />
								<Stat
									label="Odds"
									value={
										holding.price === null
											? "—"
											: `${Math.round(holding.price * 100)}%`
									}
								/>
							</span>
						</span>
					))}

					<span className="border-line flex items-center justify-between gap-3 border-t pt-2.5">
						<span className="flex items-baseline gap-2">
							<span className="text-muted text-xs font-bold tracking-[0.12em] uppercase">
								Value now
							</span>
							<span className="font-display text-xl leading-tight text-white tabular-nums">
								{bet.value === null ? "—" : formatUsd(bet.value)}
							</span>
							{pnl !== null && (
								<span
									className={`text-sm font-bold tabular-nums ${signedColor(pnl)}`}
								>
									{formatSigned(pnl)}
								</span>
							)}
						</span>

						<span className="text-muted group-hover:text-accent flex items-center gap-1 text-sm font-bold tracking-wider uppercase transition-colors">
							Trade
							<FiArrowRight aria-hidden="true" className="size-4" />
						</span>
					</span>
				</span>
			</Link>
		</article>
	);
};

export const AwaitingBetCard = ({
	bet,
	now,
}: {
	bet: TAwaitingBet;
	now: number;
}) => {
	const status = getStatus(bet, now);

	return (
		<article className="group flex min-w-0 flex-col">
			<div className="flex items-end justify-between gap-2">
				<StreamTag marketType={bet.marketType} stream={bet.stream} />

				<span className="text-muted shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase">
					Trading closed
				</span>
			</div>

			<Link
				className="flex flex-col"
				href={`/markets/${bet.marketPda}/resolution`}
			>
				<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
					{formatMarketQuestion(bet.question)}
				</h3>

				<span className="bg-surface border-accent flex flex-col gap-3 border-l-4 px-3 py-3">
					<span className="flex items-center gap-3">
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

					{bet.holdings.map((holding) => (
						<span
							className="border-line flex items-center gap-3 border-t pt-2.5"
							key={holding.side}
						>
							<SideChip side={holding.side} />

							<span className="grid min-w-0 flex-1 grid-cols-3 gap-2">
								<Stat label="Shares" value={formatShares(holding.shares)} />
								<Stat label="Stake" value={formatUsd(holding.cost)} />
								<Stat
									className="text-accent"
									label="If right"
									value={formatUsd(holding.shares)}
								/>
							</span>
						</span>
					))}
				</span>
			</Link>
		</article>
	);
};

const RESULT_STYLES: Record<
	TSettledBet["result"],
	{ label: string; className: string }
> = {
	won: { label: "Won", className: "bg-yes text-white" },
	lost: { label: "Lost", className: "bg-live text-white" },
	invalid: { label: "Invalid", className: "bg-line text-soft" },
};

export const SettledBetCard = ({ bet }: { bet: TSettledBet }) => {
	const result = RESULT_STYLES[bet.result];
	const sides = bet.holdings
		.filter((holding) => holding.heldAtClose > 0)
		.map((holding) => holding.side);

	return (
		<article className="group flex min-w-0 flex-col">
			<div className="flex items-end justify-between gap-2">
				<StreamTag marketType={bet.marketType} stream={bet.stream} />

				<span className="text-muted shrink-0 pb-1 text-sm font-bold tracking-wider whitespace-nowrap uppercase">
					{bet.outcome === "yes" || bet.outcome === "no"
						? `Result: ${bet.outcome.toUpperCase()}`
						: "Resolved"}
				</span>
			</div>

			<Link
				className="flex flex-col"
				href={`/markets/${bet.marketPda}/resolution`}
			>
				<h3 className="font-display text-page group-hover:bg-accent bg-white px-3.5 py-3 text-xl leading-tight uppercase transition-colors">
					{formatMarketQuestion(bet.question)}
				</h3>
			</Link>

			<div
				className={`bg-surface flex flex-col gap-3 border-l-4 px-3 py-3 ${
					bet.result === "won"
						? "border-yes"
						: bet.result === "lost"
							? "border-live"
							: "border-line-strong"
				}`}
			>
				<div className="flex items-center gap-3">
					<span
						className={`font-display shrink-0 px-2.5 py-1 text-lg leading-tight uppercase ${result.className}`}
					>
						{result.label}
					</span>

					<span className="flex items-center gap-1.5">
						<span className="text-muted text-xs font-bold tracking-[0.12em] uppercase">
							You picked
						</span>
						{sides.map((side) => (
							<SideChip key={side} side={side} />
						))}
					</span>
				</div>

				<div className="grid grid-cols-3 gap-2">
					<Stat label="Staked" value={formatUsd(bet.totalInvested)} />
					<Stat
						className={bet.payout > 0 ? "text-yes-ink" : "text-white"}
						label="Payout"
						value={formatUsd(bet.payout)}
					/>
					<Stat
						className={signedColor(bet.pnl)}
						label="P&L"
						value={formatSigned(bet.pnl)}
					/>
				</div>

				{bet.claimable > 0 &&
				(bet.outcome === "yes" || bet.outcome === "no") ? (
					<PortfolioClaimAction
						marketId={bet.marketId}
						marketPda={bet.marketPda}
						outcome={bet.outcome}
					/>
				) : bet.claimed > 0 ? (
					<span className="text-yes-ink flex items-center gap-2 text-sm font-bold tracking-wider uppercase">
						<FiCheckCircle aria-hidden="true" size={15} />
						Claimed {formatUsd(bet.claimed)}
					</span>
				) : null}
			</div>
		</article>
	);
};
