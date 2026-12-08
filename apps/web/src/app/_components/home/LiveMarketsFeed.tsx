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
			<div className="border-line flex items-center justify-between gap-3 border-b pb-3">
				<div className="flex items-center gap-3">
					<span className="relative flex size-2.5">
						<span className="bg-live absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping" />
						<span className="bg-live relative inline-flex size-2.5 rounded-full" />
					</span>

					<h2 className="font-display text-2xl leading-none uppercase sm:text-3xl">
						Live markets
					</h2>

					{data && (
						<span className="bg-accent font-display text-page px-2 py-0.5 text-lg leading-tight uppercase tabular-nums">
							{liveMarkets.length}
						</span>
					)}
				</div>

				<span className="text-muted text-sm font-semibold tracking-[0.12em] uppercase">
					Ending soonest first
				</span>
			</div>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
					{SKELETON_KEYS.map((key) => (
						<div className="bg-surface h-48 animate-pulse" key={key} />
					))}
				</div>
			) : isError && !data ? (
				<div className="bg-surface flex min-h-72 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
					<div className="bg-live flex size-14 items-center justify-center">
						<FiAlertTriangle className="text-live-ink size-6" />
					</div>

					<h3 className="font-display text-xl leading-tight text-white uppercase">
						Couldn't load live markets
					</h3>

					<p className="text-muted max-w-sm text-xs leading-relaxed">
						Something went wrong while fetching markets. Please try again.
					</p>

					<button
						className="border-line-strong hover:border-accent hover:text-accent hover:border-accent mt-2 flex min-h-11 cursor-pointer items-center gap-2 border px-4 py-2 text-sm font-bold tracking-wider text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-60"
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
				<div className="bg-surface flex min-h-72 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
					<div className="bg-page flex size-14 items-center justify-center">
						<FiBarChart2 className="text-accent size-6" />
					</div>

					<h3 className="font-display text-xl leading-tight text-white uppercase">
						No live markets right now
					</h3>

					<p className="text-muted max-w-sm text-xs leading-relaxed">
						New predictions are generated while streams are live.{" "}
						<a
							className="text-accent font-bold underline-offset-2 hover:underline"
							href="#live-on-youtube"
						>
							Pick a live stream below
						</a>{" "}
						and start markets, open one with the Clutch extension, or check back
						in a moment — this feed updates automatically.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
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
