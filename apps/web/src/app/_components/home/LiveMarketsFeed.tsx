"use client";

import type { IMarketView } from "@phix/shared";
import { api } from "@web/trpc/react";
import { useEffect, useState } from "react";
import { FiAlertTriangle, FiBarChart2, FiRefreshCw } from "react-icons/fi";
import LiveMarketCard from "./LiveMarketCard";

const LIVE_MARKETS_REFETCH_MS = 20_000;

const SKELETON_KEYS = ["a", "b", "c", "d", "e", "f"];

const LiveMarketsFeed = () => {
	const [now, setNow] = useState<number | null>(null);

	const { data, isLoading, isError, isRefetching, refetch } =
		api.market.getLive.useQuery(undefined, {
			refetchInterval: LIVE_MARKETS_REFETCH_MS,
		});

	useEffect(() => {
		setNow(Date.now());
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	// The server only returns unexpired markets, but drop any that expire
	// between refetches so they leave the feed immediately.
	const liveMarkets = (data ?? []).filter(
		({ expiresAt }) => now === null || expiresAt.getTime() > now,
	);

	return (
		<section className="flex flex-col gap-5">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-2.5">
					<span className="relative flex size-2.5">
						<span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
						<span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
					</span>

					<h2 className="text-base font-semibold sm:text-lg">Live markets</h2>

					{data && (
						<span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-xs text-zinc-400 tabular-nums">
							{liveMarkets.length}
						</span>
					)}
				</div>

				<span className="text-xs text-zinc-500">Ending soonest first</span>
			</div>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{SKELETON_KEYS.map((key) => (
						<div
							className="h-56 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/50"
							key={key}
						/>
					))}
				</div>
			) : isError && !data ? (
				<div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-10 text-center">
					<div className="flex size-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
						<FiAlertTriangle className="size-6 text-red-400" />
					</div>

					<h3 className="text-sm font-semibold text-zinc-200">
						Couldn't load live markets
					</h3>

					<p className="max-w-sm text-xs leading-relaxed text-zinc-400">
						Something went wrong while fetching markets. Please try again.
					</p>

					<button
						className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:border-emerald-400 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
						disabled={isRefetching}
						onClick={() => void refetch()}
						type="button"
					>
						<FiRefreshCw
							className={isRefetching ? "animate-spin" : ""}
							size={14}
						/>
						Retry
					</button>
				</div>
			) : liveMarkets.length === 0 ? (
				<div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-10 text-center">
					<div className="flex size-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
						<FiBarChart2 className="size-6 text-emerald-400" />
					</div>

					<h3 className="text-sm font-semibold text-zinc-200">
						No live markets right now
					</h3>

					<p className="max-w-sm text-xs leading-relaxed text-zinc-400">
						New predictions are generated while streams are live. Open a stream
						with the Clutch extension, or check back in a moment — this feed
						updates automatically.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{liveMarkets.map(({ stream, ...market }) => {
						const marketView: IMarketView = market;

						return (
							<LiveMarketCard
								key={market.id}
								market={marketView}
								now={now}
								stream={stream}
							/>
						);
					})}
				</div>
			)}
		</section>
	);
};

export default LiveMarketsFeed;
