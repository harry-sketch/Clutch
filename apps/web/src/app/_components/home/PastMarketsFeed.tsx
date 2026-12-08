"use client";

import { api } from "@web/trpc/react";
import { useEffect, useState } from "react";
import { FiAlertTriangle, FiArchive, FiRefreshCw } from "react-icons/fi";
import PastMarketCard from "./PastMarketCard";

const PAST_MARKETS_REFETCH_MS = 60_000;

const SKELETON_KEYS = ["a", "b", "c"];

const PastMarketsFeed = () => {
	const [now, setNow] = useState(() => Date.now());

	const {
		data,
		isLoading,
		isError,
		isRefetching,
		refetch,
		fetchNextPage,
		hasNextPage,
		isFetchingNextPage,
		isFetchNextPageError,
	} = api.market.getPast.useInfiniteQuery(
		{},
		{
			getNextPageParam: (lastPage) => lastPage.nextCursor,
			refetchInterval: PAST_MARKETS_REFETCH_MS,
		},
	);

	// Keeps "Result due" copy honest as expected times pass.
	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), 30_000);
		return () => clearInterval(intervalId);
	}, []);

	const pastMarkets = data?.pages.flatMap((page) => page.items) ?? [];

	return (
		<section
			aria-labelledby="past-markets-heading"
			className="flex flex-col gap-5"
		>
			<div className="border-line flex items-center justify-between gap-3 border-b pb-3">
				<div className="flex items-center gap-3">
					<span className="bg-muted size-2.5 rounded-full" />

					<h2
						className="font-display text-2xl leading-none uppercase sm:text-3xl"
						id="past-markets-heading"
					>
						Past markets
					</h2>
				</div>

				<span className="text-muted text-sm font-semibold tracking-[0.12em] uppercase">
					Most recent first
				</span>
			</div>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
					{SKELETON_KEYS.map((key) => (
						<div className="bg-surface h-40 animate-pulse" key={key} />
					))}
				</div>
			) : isError && !data ? (
				<div className="bg-surface flex min-h-56 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
					<div className="bg-live flex size-14 items-center justify-center">
						<FiAlertTriangle className="size-6 text-white" />
					</div>

					<h3 className="font-display text-xl leading-tight text-white uppercase">
						Couldn't load past markets
					</h3>

					<p className="text-muted max-w-sm text-xs leading-relaxed">
						Something went wrong while fetching markets. Please try again.
					</p>

					<button
						className="border-line-strong hover:border-accent hover:text-accent mt-2 flex min-h-11 cursor-pointer items-center gap-2 border px-4 py-2 text-sm font-bold tracking-wider text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-60"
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
			) : pastMarkets.length === 0 ? (
				<div className="bg-surface flex min-h-56 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
					<div className="bg-page flex size-14 items-center justify-center">
						<FiArchive className="text-accent size-6" />
					</div>

					<h3 className="font-display text-xl leading-tight text-white uppercase">
						No past markets yet
					</h3>

					<p className="text-muted max-w-sm text-xs leading-relaxed">
						Markets appear here once trading closes, along with their results.
					</p>
				</div>
			) : (
				<>
					<div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
						{pastMarkets.map((market) => (
							<PastMarketCard key={market.id} market={market} now={now} />
						))}
					</div>

					{isFetchNextPageError && (
						<p className="text-live-ink text-center text-sm" role="alert">
							Couldn't load more markets. Please try again.
						</p>
					)}

					{hasNextPage && (
						<button
							aria-busy={isFetchingNextPage}
							className="border-line-strong hover:border-accent hover:text-accent flex min-h-12 cursor-pointer items-center justify-center gap-2 self-center border px-6 text-sm font-bold tracking-[0.12em] text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-60"
							disabled={isFetchingNextPage}
							onClick={() => void fetchNextPage()}
							type="button"
						>
							{isFetchingNextPage && (
								<FiRefreshCw className="animate-spin" size={14} />
							)}
							{isFetchingNextPage ? "Loading..." : "Show more"}
						</button>
					)}
				</>
			)}
		</section>
	);
};

export default PastMarketsFeed;
