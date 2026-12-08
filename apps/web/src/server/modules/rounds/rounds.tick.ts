/**
 * One scheduler tick for automatic rounds, with its I/O injected so the
 * decision flow (flag, cap, planning, in-flight guard) is testable without a
 * database. Pure module: no env, database or network imports.
 */
import { ROUNDS_CONFIG, type TRoundsConfig } from "./rounds.config";
import {
	planNextRound,
	selectTrackedStreams,
	type TInterestCandidate,
	type TRoundPlan,
	type TRoundSummary,
} from "./rounds.logic";

export type TRoundsTickDeps<T extends TInterestCandidate> = {
	enabled: boolean;
	getCandidates: (since: Date) => Promise<T[]>;
	getLatestRounds: (streamIds: string[]) => Promise<Map<string, TRoundSummary>>;
	/** Streams recently found offline: neither tracked nor retried. */
	offlineStreamIds: ReadonlySet<string>;
	/** Streams whose round is being started right now (in this process). */
	inFlightStreamIds: ReadonlySet<string>;
	/** Per-stream retry gate (e.g. after a failed capture). */
	isRetryBlocked: (streamId: string, now: Date) => boolean;
	/** Starts a round in the background; must not throw synchronously. */
	startRound: (stream: T, plan: Exclude<TRoundPlan, { kind: "wait" }>) => void;
};

export const runRoundsTick = async <T extends TInterestCandidate>(
	deps: TRoundsTickDeps<T>,
	now: Date,
	config: TRoundsConfig = ROUNDS_CONFIG,
) => {
	if (!deps.enabled) return { tracked: [] as T[], started: [] as string[] };

	const candidates = await deps.getCandidates(
		new Date(now.getTime() - config.interestWindowMs),
	);

	const tracked = selectTrackedStreams(
		candidates,
		now,
		deps.offlineStreamIds,
		config,
	);

	if (tracked.length === 0) return { tracked, started: [] as string[] };

	const latestRounds = await deps.getLatestRounds(
		tracked.map((stream) => stream.streamId),
	);

	const started: string[] = [];

	for (const stream of tracked) {
		if (deps.inFlightStreamIds.has(stream.streamId)) continue;
		if (deps.isRetryBlocked(stream.streamId, now)) continue;

		const plan = planNextRound(
			latestRounds.get(stream.streamId) ?? null,
			now,
			config,
		);

		if (plan.kind === "wait") continue;

		deps.startRound(stream, plan);
		started.push(stream.streamId);
	}

	return { tracked, started };
};
