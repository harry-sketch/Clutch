"use client";

import { usePhixWallet } from "@web/app/_hooks/usePhixWallet";
import { api, type RouterOutputs } from "@web/trpc/react";
import { useRouter } from "next/navigation";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

/**
 * Round-creation state of a YouTube stream page, shared by the rounds panel
 * and the prediction markets sidebar so both show the same progress after
 * "Start markets": one set of queries, one start mutation.
 */

type TRounds = RouterOutputs["round"]["getByStream"];
type TStatus = RouterOutputs["round"]["webStatus"];
type TStartResult = RouterOutputs["round"]["start"];
export type TRound = TRounds["rounds"][number];
export type TRoundMarket = TRound["markets"][number];

const FAST_POLL_MS = 3_000;
const SLOW_POLL_MS = 15_000;
/** After an acknowledged start, wait this long for the round row before calling it failed. */
const START_GRACE_MS = 20_000;
/** A start that has produced no market after this long falls back to the failure message. */
const START_TIMEOUT_MS = 90_000;
/** Per-user cooldown between starts (START_COOLDOWN_MS on the server). */
const START_COOLDOWN_MS = 2 * 60 * 1000;
const RECENT_ROUNDS = 5;

const PHASE_LABELS = {
	reading: "Reading the stream…",
	writing: "Writing questions…",
	opening: "Opening markets on Solana…",
} as const;

export type TGenerationFailure = {
	message: string;
	/** When a retry can be accepted by the server (cooldown, current round). */
	retryAt: number;
};

type TStreamGeneration = {
	videoId: string;
	now: number;
	status: TStatus | undefined;
	rounds: TRounds | undefined;
	current: TRound | null;
	latest: TRound | null;
	/** A round is being created (after an acknowledged start, or by the scheduler). */
	generating: boolean;
	/** Live step of the round being created. */
	phaseLabel: string;
	/** The start request itself is in flight (button shows "Starting…"). */
	starting: boolean;
	failure: TGenerationFailure | null;
	result: TStartResult | null;
	error: string | null;
	ready: boolean;
	authenticated: boolean;
	start: () => void;
};

const StreamGenerationContext = createContext<TStreamGeneration | null>(null);

export const useStreamGeneration = () => useContext(StreamGenerationContext);

interface Props {
	videoId: string;
	children: React.ReactNode;
}

export const StreamGenerationProvider = ({ videoId, children }: Props) => {
	const router = useRouter();
	const { ready, authenticated, login } = usePhixWallet();
	const [now, setNow] = useState(() => Date.now());
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [startedRound, setStartedRound] = useState<number | null>(null);
	const [result, setResult] = useState<TStartResult | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	// Fast polling from the acknowledged start until it settles either way.
	const watching = startedAt !== null && now - startedAt < START_TIMEOUT_MS;

	const status = api.round.webStatus.useQuery(
		{ videoId },
		{
			refetchInterval: (query) =>
				query.state.data?.generating || watching ? FAST_POLL_MS : SLOW_POLL_MS,
		},
	);

	const rounds = api.round.getByStream.useQuery(
		{ platform: "youtube", identifier: videoId, limit: RECENT_ROUNDS + 1 },
		{
			refetchInterval: (query) =>
				status.data?.generating ||
				watching ||
				query.state.data?.rounds[0]?.status === "creating"
					? FAST_POLL_MS
					: SLOW_POLL_MS,
		},
	);

	const utils = api.useUtils();

	const mutation = api.round.start.useMutation({
		onSuccess: async (data) => {
			setResult(data);

			if (data.status === "started" || data.status === "generating") {
				setStartedAt(Date.now());
				setStartedRound(data.status === "started" ? data.roundNumber : null);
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

	const { mutate } = mutation;

	const latest = rounds.data?.rounds[0] ?? null;
	const current = rounds.data?.current ?? null;

	// The round this page started (by number when known, else the latest).
	const watchedRound =
		startedAt === null
			? null
			: ((startedRound !== null
					? rounds.data?.rounds.find(
							(round) => round.roundNumber === startedRound,
						)
					: latest) ?? null);

	const serverGenerating =
		status.data?.generating === true || latest?.status === "creating";

	const watchedDone =
		watchedRound !== null &&
		watchedRound.status !== "creating" &&
		watchedRound.markets.length > 0;

	let failure: TGenerationFailure | null = null;

	if (startedAt !== null && !watchedDone) {
		const cooldownEnds = startedAt + START_COOLDOWN_MS;
		const elapsed = now - startedAt;

		if (watchedRound?.status === "empty") {
			// Nothing to trade; the next round may start once this one's slot ends.
			failure = {
				message:
					"Couldn't create markets for this stream — try another live stream.",
				retryAt: Math.max(cooldownEnds, watchedRound.checkpointAt.getTime()),
			};
		} else if (
			!serverGenerating &&
			!watchedRound &&
			(status.data?.offlineRetryAt != null || elapsed > START_GRACE_MS)
		) {
			failure = {
				message:
					"Couldn't create markets for this stream — it may have ended or be blocking capture. Try another live stream.",
				retryAt: Math.max(
					cooldownEnds,
					status.data?.offlineRetryAt?.getTime() ?? 0,
				),
			};
		} else if (elapsed > START_TIMEOUT_MS) {
			failure = {
				message:
					"Creating markets is taking too long — try another live stream.",
				retryAt: cooldownEnds,
			};
		}
	}

	const generating =
		failure === null &&
		(serverGenerating ||
			(startedAt !== null && !watchedDone && now - startedAt < START_GRACE_MS));

	const phase = status.data?.phase ?? null;
	const phaseLabel = phase
		? PHASE_LABELS[phase]
		: (latest?.status === "creating" && latest.markets.length > 0) ||
				(watchedRound?.status === "creating" && watchedRound.markets.length > 0)
			? PHASE_LABELS.opening
			: PHASE_LABELS.reading;

	// Refresh the server-rendered market list once new markets exist.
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

	const start = useCallback(() => {
		setError(null);
		setResult(null);

		if (!authenticated) {
			login();
			return;
		}

		setStartedAt(null);
		setStartedRound(null);
		mutate({ videoId });
	}, [authenticated, login, mutate, videoId]);

	const value = useMemo<TStreamGeneration>(
		() => ({
			videoId,
			now,
			status: status.data,
			rounds: rounds.data,
			current,
			latest,
			generating,
			phaseLabel,
			starting: mutation.isPending,
			failure,
			result,
			error,
			ready,
			authenticated,
			start,
		}),
		[
			videoId,
			now,
			status.data,
			rounds.data,
			current,
			latest,
			generating,
			phaseLabel,
			mutation.isPending,
			failure,
			result,
			error,
			ready,
			authenticated,
			start,
		],
	);

	return (
		<StreamGenerationContext.Provider value={value}>
			{children}
		</StreamGenerationContext.Provider>
	);
};
