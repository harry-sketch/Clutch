"use client";

import { api } from "@web/trpc/react";
import { useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import InResolutionMarketCard from "./InResolutionMarketCard";

const IN_RESOLUTION_REFETCH_MS = 20_000;

const InResolutionFeed = () => {
	const [now, setNow] = useState(() => Date.now());

	const { data, isLoading, isError, isRefetching, refetch } =
		api.market.getInResolution.useQuery(undefined, {
			refetchInterval: IN_RESOLUTION_REFETCH_MS,
		});

	// Drives the per-second countdowns on the cards.
	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	const markets = data ?? [];

	return (
		<section
			aria-labelledby="in-resolution-heading"
			className="flex flex-col gap-5"
		>
			<div className="border-line flex items-center justify-between gap-3 border-b pb-3">
				<div className="flex items-center gap-3">
					<span className="relative flex size-2.5">
						{markets.length > 0 && (
							<span className="bg-accent absolute inline-flex size-full rounded-full opacity-60 motion-safe:animate-ping" />
						)}
						<span className="bg-accent relative inline-flex size-2.5 rounded-full" />
					</span>

					<h2
						className="font-display text-2xl leading-none uppercase sm:text-3xl"
						id="in-resolution-heading"
					>
						In resolution
					</h2>

					{data && (
						<span className="bg-accent font-display text-page px-2 py-0.5 text-lg leading-tight uppercase tabular-nums">
							{markets.length}
						</span>
					)}
				</div>

				<span className="text-muted text-sm font-semibold tracking-[0.12em] uppercase">
					Next result first
				</span>
			</div>

			{isLoading ? (
				<div className="bg-surface h-14 animate-pulse" />
			) : isError && !data ? (
				<div className="bg-surface flex min-h-14 items-center justify-between gap-3 px-4 py-2">
					<p className="text-muted text-sm">
						Couldn't load markets awaiting a result.
					</p>

					<button
						className="border-line-strong hover:border-accent hover:text-accent flex min-h-10 shrink-0 cursor-pointer items-center gap-2 border px-3 text-sm font-bold tracking-wider text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-60"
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
			) : markets.length === 0 ? (
				<p className="bg-surface text-muted px-4 py-4 text-sm">
					Nothing is waiting on a result right now. Markets show up here once
					trading closes, until their result is settled.
				</p>
			) : (
				<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
					{markets.map((market) => (
						<InResolutionMarketCard key={market.id} market={market} now={now} />
					))}
				</div>
			)}
		</section>
	);
};

export default InResolutionFeed;
