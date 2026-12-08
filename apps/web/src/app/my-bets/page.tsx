"use client";

import { api } from "@web/trpc/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FiArrowRight, FiCreditCard, FiRefreshCw } from "react-icons/fi";
import MyBetsBoard from "../_components/my-bets/MyBetsBoard";
import { usePhixWallet } from "../_hooks/usePhixWallet";

/** Bets move between sections as markets close and resolve. */
const MY_BETS_REFETCH_MS = 20_000;

const MyBetsPage = () => {
	const { ready, authenticated, isConnected, address, connect } =
		usePhixWallet();

	const [now, setNow] = useState(() => Date.now());

	// Drives the per-second countdowns on the cards.
	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	const { data, isLoading, isError, isRefetching, refetch } =
		api.portfolio.getMyBets.useQuery(
			{ walletAddress: address ?? "" },
			{
				enabled: ready && isConnected && Boolean(address),
				refetchInterval: MY_BETS_REFETCH_MS,
			},
		);

	const hasBets =
		data && data.live.length + data.awaiting.length + data.settled.length > 0;

	return (
		<section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 sm:px-5 lg:px-8">
			<div>
				<h1 className="font-display text-5xl leading-none text-white uppercase sm:text-6xl">
					My bets
				</h1>

				<p className="text-muted mt-2 text-sm">
					Your open bets first, then the ones waiting on a result and what
					settled.
				</p>
			</div>

			{!ready ? (
				<div className="flex flex-col gap-5">
					<div className="bg-surface h-20 animate-pulse" />
					<div className="bg-surface h-64 animate-pulse" />
				</div>
			) : !isConnected ? (
				<div className="bg-surface flex min-h-80 flex-col items-center justify-center p-8 text-center">
					<div className="bg-page mb-5 flex size-16 items-center justify-center">
						<FiCreditCard className="text-muted size-7" />
					</div>

					<h2 className="font-display text-2xl leading-tight text-white uppercase">
						Connect to see your bets
					</h2>

					<p className="text-muted mt-3 max-w-sm text-sm leading-relaxed">
						Log in with your wallet to follow the markets you've bet on, from
						live odds to the final result.
					</p>

					<button
						className="text-page bg-accent mt-6 min-h-11 cursor-pointer px-6 py-3 text-sm font-bold tracking-[0.12em] uppercase transition hover:bg-white"
						onClick={() => connect()}
						type="button"
					>
						{authenticated ? "Connect Wallet" : "Log in / Connect Wallet"}
					</button>
				</div>
			) : isLoading ? (
				<div className="flex flex-col gap-5">
					<div className="grid grid-cols-3 gap-3">
						{["a", "b", "c"].map((key) => (
							<div className="bg-surface h-20 animate-pulse" key={key} />
						))}
					</div>
					<div className="bg-surface h-64 animate-pulse" />
				</div>
			) : isError && !data ? (
				<div className="bg-surface flex min-h-14 items-center justify-between gap-3 px-4 py-2">
					<p className="text-muted text-sm">Couldn't load your bets.</p>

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
			) : !data || !hasBets ? (
				<div className="bg-surface flex min-h-80 flex-col items-center justify-center p-8 text-center">
					<h2 className="font-display text-2xl leading-tight text-white uppercase">
						No bets yet
					</h2>

					<p className="text-muted mt-3 max-w-sm text-sm leading-relaxed">
						Pick a live market, call YES or NO, and it shows up here while the
						stream plays out.
					</p>

					<Link
						className="text-page bg-accent mt-6 flex min-h-11 items-center gap-2 px-6 py-3 text-sm font-bold tracking-[0.12em] uppercase transition hover:bg-white"
						href="/"
					>
						Browse live markets
						<FiArrowRight size={16} />
					</Link>
				</div>
			) : (
				<MyBetsBoard data={data} now={now} />
			)}
		</section>
	);
};

export default MyBetsPage;
