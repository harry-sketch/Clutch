"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { api, type RouterOutputs } from "@web/trpc/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
	FiAlertTriangle,
	FiArrowRight,
	FiCamera,
	FiClock,
	FiEyeOff,
	FiLoader,
	FiPlay,
	FiUsers,
} from "react-icons/fi";

type TRound = RouterOutputs["round"]["getByStream"]["rounds"][number];
type TRoundMarket = TRound["markets"][number];
type TStartResult = RouterOutputs["round"]["start"];

/** Must match VISUAL_CAPTURE_UNAVAILABLE_NOTE in the rounds service. */
const VISUAL_CAPTURE_UNAVAILABLE_NOTE = "visual capture unavailable";

const FAST_POLL_MS = 3_000;
const SLOW_POLL_MS = 15_000;
/** After a start, keep showing "Generating" this long even before the round row exists. */
const START_GRACE_MS = 20_000;
/** With auto rounds, the next round starts right at the checkpoint. */
const NEXT_ROUND_GRACE_MS = 90_000;
const RECENT_ROUNDS = 5;

const formatCountdown = (ms: number) => {
	const totalSecs = Math.max(0, Math.ceil(ms / 1000));
	const mins = Math.floor(totalSecs / 60);
	const secs = totalSecs % 60;

	return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const formatClock = (date: Date) =>
	date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const marketTypeTag = (market: TRoundMarket) =>
	market.marketType === "viewer_count"
		? { label: "Viewers", icon: FiUsers, className: "bg-viewers text-white" }
		: { label: "On screen", icon: FiCamera, className: "bg-white text-page" };

const MarketRow = ({ market, now }: { market: TRoundMarket; now: number }) => {
	const tag = marketTypeTag(market);
	const TagIcon = tag.icon;
	const isOpen = market.status === "active" && market.expiresAt.getTime() > now;

	const result =
		market.status === "resolved"
			? market.outcome
				? `Result · ${market.outcome}`
				: "Resolved"
			: isOpen
				? `Closes ${formatCountdown(market.expiresAt.getTime() - now)}`
				: "Awaiting result";

	return (
		<li>
			<Link
				className="group bg-page hover:bg-surface-2 flex flex-col gap-2 p-3 transition-colors"
				href={`/markets/${market.marketPda}`}
			>
				<span className="flex items-center justify-between gap-2">
					<span
						className={`flex items-center gap-1.5 px-2 py-0.5 text-xs font-bold tracking-[0.12em] uppercase ${tag.className}`}
					>
						<TagIcon aria-hidden="true" size={12} />
						{tag.label}
					</span>

					<span
						className={`text-sm font-bold tracking-wider uppercase tabular-nums ${isOpen ? "text-accent" : "text-muted"}`}
					>
						{result}
					</span>
				</span>

				<span className="text-base leading-snug font-semibold text-white">
					{market.question}
				</span>

				{isOpen && (
					<span className="text-accent flex items-center gap-1.5 text-sm font-bold tracking-[0.12em] uppercase">
						Trade market
						<FiArrowRight
							aria-hidden="true"
							className="transition-transform group-hover:translate-x-0.5"
						/>
					</span>
				)}
			</Link>
		</li>
	);
};

const RoundNotes = ({ round }: { round: TRound }) => {
	const visualUnavailable =
		round.note?.includes(VISUAL_CAPTURE_UNAVAILABLE_NOTE) &&
		round.visualMarketCount === 0;

	if (visualUnavailable) {
		return (
			<p className="text-muted flex items-center gap-2 text-sm">
				<FiEyeOff aria-hidden="true" className="shrink-0" />
				Visual markets unavailable for this stream (the server couldn't capture
				its video).
			</p>
		);
	}

	if (round.status === "empty") {
		return (
			<p className="text-muted flex items-center gap-2 text-sm">
				<FiAlertTriangle aria-hidden="true" className="shrink-0" />
				No markets this round: nothing on screen made a fair question.
			</p>
		);
	}

	return null;
};

const GeneratingState = ({ label }: { label: string }) => (
	<div className="bg-page flex items-center gap-4 p-4" role="status">
		<FiLoader
			aria-hidden="true"
			className="text-accent size-6 shrink-0 motion-safe:animate-spin"
		/>

		<div className="flex flex-col gap-0.5">
			<span className="font-display text-xl leading-tight text-white uppercase">
				{label}
			</span>
			<span className="text-muted text-sm leading-snug">
				Capturing the stream, writing questions and opening markets on-chain.
				This takes about a minute.
			</span>
		</div>
	</div>
);

interface Props {
	videoId: string;
	/** False when YouTube says the video is not live (no start button then). */
	isLive?: boolean | null;
}

const StreamRounds: React.FC<Props> = ({ videoId, isLive }) => {
	const router = useRouter();
	const { ready, authenticated, login } = usePhixWallet();
	const [now, setNow] = useState(() => Date.now());
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [result, setResult] = useState<TStartResult | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	const startPending = startedAt !== null && now - startedAt < START_GRACE_MS;

	const status = api.round.webStatus.useQuery(
		{ videoId },
		{
			refetchInterval: (query) =>
				query.state.data?.generating || startPending
					? FAST_POLL_MS
					: SLOW_POLL_MS,
		},
	);

	const rounds = api.round.getByStream.useQuery(
		{ platform: "youtube", identifier: videoId, limit: RECENT_ROUNDS + 1 },
		{
			refetchInterval: (query) =>
				status.data?.generating ||
				startPending ||
				query.state.data?.rounds[0]?.status === "creating"
					? FAST_POLL_MS
					: SLOW_POLL_MS,
		},
	);

	const utils = api.useUtils();

	const start = api.round.start.useMutation({
		onSuccess: async (data) => {
			setResult(data);

			if (data.status === "started" || data.status === "generating") {
				setStartedAt(Date.now());
			}

			await Promise.all([
				utils.round.webStatus.invalidate({ videoId }),
				utils.round.getByStream.invalidate(),
			]);
		},
		onError: (mutationError) => {
			setError(
				mutationError.data?.code === "UNAUTHORIZED"
					? "Please log in again to start markets."
					: "Couldn't start markets. Please try again.",
			);
		},
	});

	const latest = rounds.data?.rounds[0] ?? null;
	const current = rounds.data?.current ?? null;

	const generating =
		start.isPending ||
		status.data?.generating === true ||
		latest?.status === "creating" ||
		(startPending && !current);

	// Refresh the server-rendered market list once a round's markets exist.
	const lastMarketCount = useRef<number | null>(null);
	const marketCount =
		rounds.data?.rounds.reduce((sum, round) => sum + round.markets.length, 0) ??
		null;

	useEffect(() => {
		if (marketCount === null) return;

		if (
			lastMarketCount.current !== null &&
			marketCount > lastMarketCount.current
		) {
			router.refresh();
		}

		lastMarketCount.current = marketCount;
	}, [marketCount, router]);

	const autoRounds = status.data?.autoRounds ?? true;

	const nextRoundComing =
		!current &&
		!generating &&
		autoRounds &&
		status.data?.tracked === true &&
		latest !== null &&
		now - latest.checkpointAt.getTime() < NEXT_ROUND_GRACE_MS;

	const offline =
		!generating && !current && status.data?.offlineRetryAt != null;

	const blocked = result?.status === "blocked" ? result : null;

	const onStart = () => {
		setError(null);
		setResult(null);

		if (!authenticated) {
			login();
			return;
		}

		start.mutate({ videoId });
	};

	const tradingClosesAt = current?.markets.length
		? Math.min(...current.markets.map((market) => market.expiresAt.getTime()))
		: null;

	const pastRounds = (rounds.data?.rounds ?? [])
		.filter((round) => round.id !== current?.id && round.status !== "creating")
		.slice(0, RECENT_ROUNDS);

	return (
		<section className="bg-surface border-accent flex shrink-0 flex-col gap-4 border-t-4 p-4 sm:p-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="font-display text-2xl leading-none uppercase">
					{current ? `Round ${current.roundNumber}` : "Market rounds"}
				</h2>

				<span className="text-muted text-sm font-semibold tracking-[0.12em] uppercase">
					{autoRounds ? "New round every 10 min" : "One round per start"}
				</span>
			</div>

			{current ? (
				<div className="flex flex-col gap-3">
					<div className="grid grid-cols-2 gap-px">
						<div className="bg-page flex flex-col gap-1 p-3">
							<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
								Trading closes
							</span>
							<span className="font-display text-accent text-3xl leading-none tabular-nums">
								{tradingClosesAt !== null && tradingClosesAt > now
									? formatCountdown(tradingClosesAt - now)
									: "Closed"}
							</span>
						</div>

						<div className="bg-page flex flex-col gap-1 p-3">
							<span className="text-muted flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] uppercase">
								<FiClock aria-hidden="true" />
								Checkpoint
							</span>
							<span className="font-display text-3xl leading-none text-white tabular-nums">
								{formatCountdown(current.checkpointAt.getTime() - now)}
							</span>
						</div>
					</div>

					<RoundNotes round={current} />

					{current.markets.length > 0 && (
						<ul className="flex flex-col gap-2">
							{current.markets.map((market) => (
								<MarketRow key={market.id} market={market} now={now} />
							))}
						</ul>
					)}

					{autoRounds && status.data?.tracked && (
						<p className="text-muted text-sm">
							Round {current.roundNumber + 1} starts at the checkpoint (
							{formatClock(current.checkpointAt)}) while people are watching or
							trading.
						</p>
					)}
				</div>
			) : generating ? (
				<GeneratingState
					label={
						latest?.status === "creating" && latest.roundNumber > 1
							? `Generating round ${latest.roundNumber}…`
							: "Generating markets…"
					}
				/>
			) : nextRoundComing ? (
				<GeneratingState label="Next round starting…" />
			) : (
				<div className="flex flex-col gap-3">
					{isLive === false ? (
						<p className="bg-page text-soft flex items-start gap-2 p-3 text-sm leading-snug">
							<FiAlertTriangle
								aria-hidden="true"
								className="text-muted mt-0.5 shrink-0"
							/>
							This video isn't live right now, so no new markets can start. Pick
							a stream that's on air from the home page.
						</p>
					) : offline ? (
						<p className="bg-page text-soft flex items-start gap-2 p-3 text-sm leading-snug">
							<FiAlertTriangle
								aria-hidden="true"
								className="text-live-ink mt-0.5 shrink-0"
							/>
							Couldn't read this stream — it may have ended or be blocking
							capture. Try again in a couple of minutes, or pick another live
							stream.
						</p>
					) : (
						<p className="text-soft text-base leading-relaxed">
							{autoRounds
								? "Start a round of prediction markets on this stream: how many people are watching at the 10-minute checkpoint, and what's on screen. New rounds follow every 10 minutes while people are watching or trading."
								: "Start one round of prediction markets on this stream: how many people are watching at the 10-minute checkpoint, and what's on screen."}
						</p>
					)}

					{isLive !== false && (
						<button
							className="bg-accent text-page flex min-h-12 cursor-pointer items-center justify-center gap-2 px-5 text-base font-bold tracking-[0.12em] uppercase transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
							disabled={!ready || start.isPending}
							onClick={onStart}
							type="button"
						>
							<FiPlay aria-hidden="true" />
							{authenticated ? "Start markets" : "Log in to start markets"}
						</button>
					)}

					{!status.data?.viewerMarketsAvailable && status.data && (
						<p className="text-muted text-xs">
							Viewer-count markets are off on this server; rounds use visual
							markets only.
						</p>
					)}
				</div>
			)}

			{result?.status === "existing" && !current && !generating && (
				<p className="bg-page text-soft p-3 text-sm leading-snug" role="status">
					This stream already has open markets — trade them in the Prediction
					Markets list.
				</p>
			)}

			{(blocked || error) && !current && !generating && (
				<p
					className={`flex items-start gap-2 p-3 text-sm leading-snug font-semibold ${
						blocked?.reason === "capacity" || blocked?.reason === "cooldown"
							? "bg-accent text-page"
							: "bg-live text-white"
					}`}
					role="alert"
				>
					<FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
					<span>
						{blocked?.message ?? error}
						{blocked?.reason === "capacity" && (
							<>
								{" "}
								<Link className="underline underline-offset-2" href="/">
									See live markets
								</Link>
							</>
						)}
					</span>
				</p>
			)}

			{pastRounds.length > 0 && (
				<div className="border-line flex flex-col gap-2 border-t pt-4">
					<h3 className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
						Recent rounds
					</h3>

					<ul className="flex flex-col gap-3">
						{pastRounds.map((round) => (
							<li className="flex flex-col gap-2" key={round.id}>
								<span className="flex items-center justify-between gap-2 text-sm font-bold tracking-wider uppercase">
									<span className="text-white">Round {round.roundNumber}</span>
									<span className="text-muted tabular-nums">
										Checkpoint {formatClock(round.checkpointAt)}
									</span>
								</span>

								<RoundNotes round={round} />

								{round.markets.length > 0 && (
									<ul className="flex flex-col gap-2">
										{round.markets.map((market) => (
											<MarketRow key={market.id} market={market} now={now} />
										))}
									</ul>
								)}
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	);
};

export default StreamRounds;
