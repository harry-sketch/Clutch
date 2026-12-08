/**
 * Checks for the automatic round rules (PHIX_AUTO_ROUNDS_ENABLED).
 * Run: `bun scripts/verify-rounds-logic.ts` (from apps/web). No database needed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	type TQuotaBudget,
	trySpendQuota,
	YOUTUBE_NON_CRITICAL_DAILY_UNITS,
} from "../src/server/modules/discovery/youtube-quota";
import {
	CHECKPOINT_TRADING_DURATION_SECS,
	CHECKPOINT_WINDOW_MS,
	computeObserveAt,
	isWithinCheckpointWindow,
} from "../src/server/modules/market/checkpoint";
import {
	isAutoRoundsFlagOn,
	NOMINAL_ROUND_MS,
	ROUNDS_CONFIG,
} from "../src/server/modules/rounds/rounds.config";
import {
	alignedDurationSecs,
	isCheckpointLeftToRounds,
	isStreamLive,
	isWalletFunded,
	pickRoundVisualDrafts,
	planNextRound,
	remainingAlignedDurationSecs,
	roundCheckpoint,
	roundTradingEndSecs,
	roundWorstCaseCost,
	selectTrackedStreams,
	shouldAttemptVisual,
	type TRoundSummary,
} from "../src/server/modules/rounds/rounds.logic";
import { runRoundsTick } from "../src/server/modules/rounds/rounds.tick";

const cases: [string, () => void | Promise<void>][] = [];
const test = (name: string, fn: () => void | Promise<void>) =>
	cases.push([name, fn]);

const T0 = new Date("2026-12-08T12:00:00.000Z");
const at = (ms: number) => new Date(T0.getTime() + ms);
const MIN = 60_000;

const round = (overrides: Partial<TRoundSummary> = {}): TRoundSummary => ({
	id: "round-1",
	roundNumber: 1,
	startsAt: T0,
	observeAt: at(10 * MIN + 20_000),
	...overrides,
});

test("defaults match the approved brief", () => {
	assert.equal(ROUNDS_CONFIG.viewerGrowthThresholdBps, 500);
	assert.equal(ROUNDS_CONFIG.maxVisualMarketsPerRound, 1);
	assert.equal(ROUNDS_CONFIG.maxTrackedStreams, 10);
	assert.equal(ROUNDS_CONFIG.interestWindowMs, 5 * MIN);
	assert.equal(ROUNDS_CONFIG.emptyVisualRoundsBeforeBackoff, 2);
	assert.equal(ROUNDS_CONFIG.visualRetryMs, 30 * MIN);
	assert.equal(NOMINAL_ROUND_MS, 10 * MIN);
	assert.ok(ROUNDS_CONFIG.chainStartCutoffMs < CHECKPOINT_WINDOW_MS);
	assert.ok(ROUNDS_CONFIG.checkpointHandoffMs > ROUNDS_CONFIG.tickMs);
});

test("slot: first round starts immediately with a fresh baseline", () => {
	assert.deepEqual(planNextRound(null, T0), {
		kind: "fresh",
		roundNumber: 1,
		startsAt: T0,
	});
});

test("slot: wait until the latest round's checkpoint", () => {
	const latest = round();
	const plan = planNextRound(latest, at(10 * MIN + 19_999));

	assert.equal(plan.kind, "wait");
	assert.equal(
		plan.kind === "wait" && plan.until.getTime(),
		latest.observeAt?.getTime(),
	);
});

test("slot: round N+1 starts exactly at round N's checkpoint", () => {
	const latest = round();
	const checkpoint = latest.observeAt as Date;

	for (const offset of [0, 3_000, ROUNDS_CONFIG.chainStartCutoffMs]) {
		const plan = planNextRound(latest, new Date(checkpoint.getTime() + offset));

		assert.deepEqual(plan, {
			kind: "chained",
			roundNumber: 2,
			startsAt: checkpoint,
			previousRoundId: "round-1",
		});
	}
});

test("slot: after a gap the next round starts now with a fresh baseline", () => {
	const latest = round();
	const late = new Date(
		(latest.observeAt as Date).getTime() + ROUNDS_CONFIG.chainStartCutoffMs + 1,
	);

	assert.deepEqual(planNextRound(latest, late), {
		kind: "fresh",
		roundNumber: 2,
		startsAt: late,
	});

	const hourLater = at(70 * MIN);
	assert.deepEqual(planNextRound(latest, hourLater), {
		kind: "fresh",
		roundNumber: 2,
		startsAt: hourLater,
	});
});

test("slot: a round without markets (empty or still creating) occupies its nominal 10 minutes", () => {
	const empty = round({ observeAt: null });

	assert.equal(roundCheckpoint(empty).getTime(), T0.getTime() + 10 * MIN);
	assert.equal(planNextRound(empty, at(9 * MIN)).kind, "wait");
	assert.equal(planNextRound(empty, at(10 * MIN)).kind, "chained");
});

test("baseline reuse: the chained capture is inside round N's checkpoint window", () => {
	const latest = round();
	const checkpoint = latest.observeAt as Date;
	const plan = planNextRound(latest, new Date(checkpoint.getTime() + 2_000));

	assert.equal(plan.kind, "chained");

	// The capture happens after planning (yt-dlp/ffmpeg take a few seconds)
	// and is stored once: as round N's checkpoint evidence and round N+1's
	// baseline. Any capture started before the cutoff, completing within the
	// remaining window, is valid evidence for round N.
	const latestCaptureStart = new Date(
		checkpoint.getTime() + ROUNDS_CONFIG.chainStartCutoffMs,
	);
	assert.ok(isWithinCheckpointWindow(latestCaptureStart, checkpoint));
	assert.ok(
		isWithinCheckpointWindow(
			new Date(latestCaptureStart.getTime() + 2_000),
			checkpoint,
		),
	);
	assert.equal(
		plan.kind === "chained" && plan.startsAt.getTime(),
		checkpoint.getTime(),
	);
});

test("alignment: every market of a round ends at the same on-chain second", () => {
	const start = Math.floor(T0.getTime() / 1000);
	const end = roundTradingEndSecs(start);

	assert.equal(
		end - start,
		CHECKPOINT_TRADING_DURATION_SECS + ROUNDS_CONFIG.creationAlignBudgetSecs,
	);

	for (const delay of [0, 4, 11, ROUNDS_CONFIG.creationAlignBudgetSecs]) {
		const duration = alignedDurationSecs(end, start + delay);

		assert.equal(start + delay + duration, end);
		assert.ok(duration >= CHECKPOINT_TRADING_DURATION_SECS);
	}

	// Past the budget, durations never drop below the verified pm-AMM minimum.
	assert.equal(
		alignedDurationSecs(end, start + ROUNDS_CONFIG.creationAlignBudgetSecs + 5),
		CHECKPOINT_TRADING_DURATION_SECS,
	);

	// Past the budget a market is not created at all (it would end later
	// than the others and need its own capture).
	for (const delay of [0, 7, ROUNDS_CONFIG.creationAlignBudgetSecs]) {
		assert.equal(
			start + delay + (remainingAlignedDurationSecs(end, start + delay) ?? 0),
			end,
		);
	}
	assert.equal(
		remainingAlignedDurationSecs(
			end,
			start + ROUNDS_CONFIG.creationAlignBudgetSecs + 1,
		),
		null,
	);

	// Same end time -> same checkpoint -> one capture settles all markets.
	const observeAt = computeObserveAt(new Date(end * 1000));
	assert.equal(observeAt.getTime(), (end + 60) * 1000);
});

const candidate = (streamId: string, minutesAgo: number) => ({
	streamId,
	lastInterestAt: new Date(T0.getTime() - minutesAgo * MIN),
});

test("tracking: interest within 5 minutes qualifies", () => {
	const tracked = selectTrackedStreams(
		[candidate("a", 1), candidate("b", 4.9), candidate("c", 5.1)],
		T0,
		new Set(),
	);

	assert.deepEqual(
		tracked.map((stream) => stream.streamId),
		["a", "b"],
	);
});

test("tracking: cap of 10, oldest interest dropped first", () => {
	const recent = Array.from({ length: 10 }, (_, index) =>
		candidate(`s${index + 1}`, (index + 1) * 0.4),
	);
	const tracked = selectTrackedStreams(
		[candidate("oldest", 4.5), ...recent],
		T0,
		new Set(),
	);

	assert.deepEqual(
		tracked.map((stream) => stream.streamId),
		recent.map((stream) => stream.streamId),
	);
});

test("tracking: streams found offline are skipped and free their slot", () => {
	const recent = Array.from({ length: 11 }, (_, index) =>
		candidate(`s${index + 1}`, (index + 1) * 0.4),
	);
	const tracked = selectTrackedStreams(recent, T0, new Set(["s2"]));

	assert.deepEqual(
		tracked.map((stream) => stream.streamId),
		recent
			.map((stream) => stream.streamId)
			.filter((streamId) => streamId !== "s2"),
	);
});

test("liveness: trusted evidence only (YouTube reading or server capture)", () => {
	const live = (
		viewerStatus: Parameters<typeof isStreamLive>[0]["viewerStatus"],
		serverFramesCaptured: boolean,
	) => isStreamLive({ viewerStatus, serverFramesCaptured });

	assert.equal(live("live", false), true);
	assert.equal(live("skipped", true), true);
	assert.equal(live("unavailable", true), true);
	assert.equal(live("not_live", false), false);
	assert.equal(live("unavailable", false), false);
	assert.equal(live("skipped", false), false);
	// YouTube saying not_live wins over any frame.
	assert.equal(live("not_live", true), false);
});

const attempt = (minutesAgo: number, visualMarketCount: number) => ({
	startsAt: new Date(T0.getTime() - minutesAgo * MIN),
	visualAttempted: true,
	visualMarketCount,
});

const skipped = (minutesAgo: number) => ({
	startsAt: new Date(T0.getTime() - minutesAgo * MIN),
	visualAttempted: false,
	visualMarketCount: 0,
});

test("back-off: attempt while fewer than 2 consecutive empty rounds", () => {
	assert.equal(shouldAttemptVisual([], T0), true);
	assert.equal(shouldAttemptVisual([attempt(10, 0)], T0), true);
	assert.equal(shouldAttemptVisual([attempt(10, 0), attempt(20, 1)], T0), true);
	assert.equal(
		shouldAttemptVisual([attempt(10, 1), attempt(20, 0), attempt(30, 0)], T0),
		true,
	);
});

test("back-off: after 2 empty rounds, retry only every 30 minutes", () => {
	assert.equal(
		shouldAttemptVisual([attempt(10, 0), attempt(20, 0)], T0),
		false,
	);
	assert.equal(
		shouldAttemptVisual(
			[skipped(10), skipped(20), attempt(29, 0), attempt(39, 0)],
			T0,
		),
		false,
	);
	assert.equal(
		shouldAttemptVisual(
			[skipped(10), skipped(20), attempt(30, 0), attempt(40, 0)],
			T0,
		),
		true,
	);
	// A failed retry keeps the back-off; a success clears it.
	assert.equal(
		shouldAttemptVisual(
			[attempt(5, 0), skipped(15), attempt(35, 0), attempt(45, 0)],
			T0,
		),
		false,
	);
	assert.equal(
		shouldAttemptVisual(
			[attempt(5, 2), skipped(15), attempt(35, 0), attempt(45, 0)],
			T0,
		),
		true,
	);
});

test("visual drafts: one per round by default, no repeats of recent or each other", () => {
	const draft = (question: string) => ({ question });
	const drafts = [
		draft("At the 10-minute mark, will SW have 120 or more runs?"),
		draft("At the 10-minute mark, will SW have 120 or more runs?"),
		draft("At the 10-minute mark, will SW have lost 4 or more wickets?"),
		draft("At the 10-minute mark, will the over count show 16.0 or more?"),
	];

	// Default: one visual market per round (plus the one viewer market).
	assert.deepEqual(
		pickRoundVisualDrafts(drafts, []).map((d) => d.question),
		[drafts[0]?.question],
	);
	// A higher cap still never repeats a question within the round.
	assert.deepEqual(
		pickRoundVisualDrafts(drafts, [], 2).map((d) => d.question),
		[drafts[0]?.question, drafts[2]?.question],
	);

	// A stored question carries its absolute observation time; still a repeat.
	const recent = [
		"Will SW have 120 or more runs at 10:49:07 PM IST on December 8, 2026?",
	];
	assert.deepEqual(
		pickRoundVisualDrafts(drafts, recent).map((d) => d.question),
		[drafts[2]?.question],
	);
	assert.deepEqual(
		pickRoundVisualDrafts(drafts, recent, 2).map((d) => d.question),
		[drafts[2]?.question, drafts[3]?.question],
	);
	assert.deepEqual(pickRoundVisualDrafts(drafts.slice(0, 2), recent), []);
});

test("wallet guard: a round must leave both minimums after its own spend", () => {
	const cost = roundWorstCaseCost();
	const ok = {
		sol: ROUNDS_CONFIG.minWalletSol + cost.sol,
		mockUSDC: ROUNDS_CONFIG.minWalletMockUsdc + cost.mockUSDC,
	};

	// Exactly at the minimums is not enough: the round itself still spends.
	assert.equal(
		isWalletFunded({
			sol: ROUNDS_CONFIG.minWalletSol,
			mockUSDC: ROUNDS_CONFIG.minWalletMockUsdc,
		}),
		false,
	);

	assert.equal(isWalletFunded(ok), true);
	assert.equal(isWalletFunded({ ...ok, sol: ok.sol - 0.01 }), false);
	assert.equal(isWalletFunded({ ...ok, mockUSDC: ok.mockUSDC - 1 }), false);
});

/**
 * In-memory stand-in for `stream_rounds` with the same (stream, round number)
 * uniqueness, and a startRound that claims like `claimRound`.
 */
const createFakeRounds = () => {
	const rows = new Map<string, TRoundSummary & { streamId: string }>();
	const claims: string[] = [];
	let nextId = 1;

	const claim = (
		streamId: string,
		roundNumber: number,
		startsAt: Date,
		observeAt: Date,
	) => {
		const key = `${streamId}:${roundNumber}`;

		if (rows.has(key)) return false;

		rows.set(key, {
			id: `r${nextId++}`,
			streamId,
			roundNumber,
			startsAt,
			observeAt,
		});
		claims.push(key);

		return true;
	};

	const latest = async (streamIds: string[]) => {
		const map = new Map<string, TRoundSummary>();

		for (const row of rows.values()) {
			if (!streamIds.includes(row.streamId)) continue;

			const current = map.get(row.streamId);

			if (!current || row.roundNumber > current.roundNumber) {
				map.set(row.streamId, row);
			}
		}

		return map;
	};

	return { rows, claims, claim, latest };
};

const tickDeps = (
	fake: ReturnType<typeof createFakeRounds>,
	inFlight: Set<string>,
	candidates = [candidate("s1", 1)],
) => ({
	enabled: true,
	getCandidates: async () => candidates,
	getLatestRounds: fake.latest,
	offlineStreamIds: new Set<string>(),
	inFlightStreamIds: inFlight,
	isRetryBlocked: () => false,
	startRound: (
		stream: { streamId: string },
		plan: { roundNumber: number; startsAt: Date },
	) => {
		inFlight.add(stream.streamId);
		// Markets end ~10 minutes after the start (aligned trading + checkpoint gap).
		fake.claim(
			stream.streamId,
			plan.roundNumber,
			plan.startsAt,
			new Date(plan.startsAt.getTime() + NOMINAL_ROUND_MS + 30_000),
		);
	},
});

test("idempotency: overlapping ticks and instances never create a slot twice", async () => {
	const fake = createFakeRounds();

	// Two instances (separate in-flight sets) ticking at the same moment.
	await Promise.all([
		runRoundsTick(tickDeps(fake, new Set()), T0),
		runRoundsTick(tickDeps(fake, new Set()), T0),
	]);

	assert.deepEqual(fake.claims, ["s1:1"]);

	// A restarted process (empty in-memory state) derives "wait" from the DB.
	const restarted = await runRoundsTick(tickDeps(fake, new Set()), at(MIN));
	assert.deepEqual(restarted.started, []);
	assert.deepEqual(fake.claims, ["s1:1"]);
});

test("idempotency: rounds chain back-to-back across restarts", async () => {
	const fake = createFakeRounds();

	await runRoundsTick(tickDeps(fake, new Set()), T0);

	const round1 = fake.rows.get("s1:1");
	assert.ok(round1?.observeAt);

	// Round 1's checkpoint arrives; a fresh process starts round 2 at it.
	// Someone traded at minute 8 of round 1, so the stream still has interest
	// inside the window when the checkpoint comes.
	const tickAt = new Date(round1.observeAt.getTime() + 4_000);
	const tradedDuringRound1 = [
		{ streamId: "s1", lastInterestAt: new Date(T0.getTime() + 8 * MIN) },
	];
	await runRoundsTick(tickDeps(fake, new Set(), tradedDuringRound1), tickAt);
	await runRoundsTick(tickDeps(fake, new Set(), tradedDuringRound1), tickAt);

	const round2 = fake.rows.get("s1:2");
	assert.deepEqual(fake.claims, ["s1:1", "s1:2"]);
	assert.equal(round2?.startsAt.getTime(), round1.observeAt.getTime());
});

test("interest window: a stream nobody touched for 5 minutes does not chain", async () => {
	const fake = createFakeRounds();

	await runRoundsTick(tickDeps(fake, new Set()), T0);

	const round1 = fake.rows.get("s1:1");
	assert.ok(round1?.observeAt);

	// Last interest was 1 minute before round 1 started; at its checkpoint
	// that is more than 5 minutes ago, so the slot is released instead.
	const tickAt = new Date(round1.observeAt.getTime() + 4_000);
	const result = await runRoundsTick(tickDeps(fake, new Set()), tickAt);

	assert.deepEqual(result.started, []);
	assert.deepEqual(fake.claims, ["s1:1"]);
});

test("in-flight guard: a stream with a round being started is skipped", async () => {
	const fake = createFakeRounds();
	const result = await runRoundsTick(tickDeps(fake, new Set(["s1"])), T0);

	assert.deepEqual(result.started, []);
	assert.deepEqual(fake.claims, []);
});

test('flag: on by default, only "false" turns it off', () => {
	assert.equal(isAutoRoundsFlagOn(undefined), true);
	assert.equal(isAutoRoundsFlagOn(""), true);
	assert.equal(isAutoRoundsFlagOn("true"), true);
	assert.equal(isAutoRoundsFlagOn("false"), false);

	const envSource = readFileSync(
		new URL("../src/env.js", import.meta.url),
		"utf8",
	);
	assert.match(
		envSource,
		/PHIX_AUTO_ROUNDS_ENABLED: z\.enum\(\["true", "false"\]\)\.default\("true"\)/,
	);

	const example = readFileSync(
		new URL("../.env.example", import.meta.url),
		"utf8",
	);
	assert.match(example, /^PHIX_AUTO_ROUNDS_ENABLED="true"$/m);
});

test("startup: old streams without recent interest never start rounds", async () => {
	const fake = createFakeRounds();
	const stale = Array.from({ length: 50 }, (_, index) =>
		candidate(`old-${index}`, 5.1 + index * 60),
	);

	const result = await runRoundsTick(tickDeps(fake, new Set(), stale), T0);

	assert.deepEqual(result.tracked, []);
	assert.deepEqual(fake.claims, []);
});

test("startup: a burst of interested streams starts at most 10 rounds", async () => {
	const fake = createFakeRounds();
	const recent = Array.from({ length: 14 }, (_, index) =>
		candidate(`s${index}`, (index + 1) * 0.3),
	);

	const result = await runRoundsTick(tickDeps(fake, new Set(), recent), T0);

	assert.equal(result.started.length, ROUNDS_CONFIG.maxTrackedStreams);
	assert.deepEqual(
		result.started,
		Array.from({ length: 10 }, (_, index) => `s${index}`),
	);
});

test("wallet guard: rounds being created reserve their worst-case spend", () => {
	// One viewer market + one visual market.
	const cost = roundWorstCaseCost();
	assert.equal(cost.mockUSDC, 20);
	assert.equal(cost.sol, 0.06);

	const balance = { sol: 2, mockUSDC: 100 };

	// 100 - 20 × (n + 1) >= 40: n rounds in flight plus the one being
	// admitted, so at most 3 rounds at once.
	assert.equal(isWalletFunded(balance, 0), true);
	assert.equal(isWalletFunded(balance, 1), true);
	assert.equal(isWalletFunded(balance, 2), true);
	assert.equal(isWalletFunded(balance, 3), false);
	// 59.99 mock USDC cannot pay for a round and keep the 40 minimum.
	assert.equal(isWalletFunded({ sol: 2, mockUSDC: 59.99 }, 0), false);
	assert.equal(isWalletFunded({ sol: 2, mockUSDC: 60 }, 0), true);
	// 0.30 - 0.06 × 2 < 0.2.
	assert.equal(isWalletFunded({ sol: 0.3, mockUSDC: 1_000 }, 1), false);
});

test("checkpoint hand-off: viewer and frame ownership are separate", () => {
	const observeAt = at(10 * MIN);
	const viewer = { roundId: "r1", observeAt, marketType: "viewer_count" };
	const visual = { roundId: "r1", observeAt, marketType: "visual_checkpoint" };
	const afterHandoff = at(10 * MIN + ROUNDS_CONFIG.checkpointHandoffMs);
	const capturing =
		(...kinds: ("viewer" | "frames")[]) =>
		(_roundId: string, kind: "viewer" | "frames") =>
			kinds.includes(kind);

	// Inside the hand-off delay the rounds scheduler owns both kinds.
	for (const market of [viewer, visual]) {
		assert.equal(
			isCheckpointLeftToRounds(market, at(10 * MIN + 1_000), {
				enabled: true,
				isCapturing: capturing(),
			}),
			true,
		);
	}

	// A slow frame capture still running: the viewer read already finished
	// (recorded or failed), so viewer markets go back to the fallback.
	const framesOnly = { enabled: true, isCapturing: capturing("frames") };
	assert.equal(
		isCheckpointLeftToRounds(viewer, afterHandoff, framesOnly),
		false,
	);
	assert.equal(
		isCheckpointLeftToRounds(visual, afterHandoff, framesOnly),
		true,
	);

	const viewerOnly = { enabled: true, isCapturing: capturing("viewer") };
	assert.equal(
		isCheckpointLeftToRounds(viewer, afterHandoff, viewerOnly),
		true,
	);
	assert.equal(
		isCheckpointLeftToRounds(visual, afterHandoff, viewerOnly),
		false,
	);

	// Nothing under way: the fallback takes both.
	const idle = { enabled: true, isCapturing: capturing() };
	assert.equal(isCheckpointLeftToRounds(viewer, afterHandoff, idle), false);
	assert.equal(isCheckpointLeftToRounds(visual, afterHandoff, idle), false);
});

test('flag "false": the checkpoint scheduler handles every market as before', () => {
	const off = {
		enabled: isAutoRoundsFlagOn("false"),
		isCapturing: () => true,
	};

	assert.equal(
		isCheckpointLeftToRounds(
			{ roundId: "r1", observeAt: at(10 * MIN), marketType: "viewer_count" },
			at(10 * MIN),
			off,
		),
		false,
	);
	assert.equal(
		isCheckpointLeftToRounds(
			{ roundId: null, observeAt: at(10 * MIN), marketType: "viewer_count" },
			at(10 * MIN),
			{ enabled: true, isCapturing: () => true },
		),
		false,
	);
});

test('flag "false": the tick is a no-op and touches nothing', async () => {
	const fail = () => {
		throw new Error("must not be called when PHIX_AUTO_ROUNDS_ENABLED is off");
	};

	const result = await runRoundsTick(
		{
			enabled: isAutoRoundsFlagOn("false"),
			getCandidates: fail,
			getLatestRounds: fail,
			offlineStreamIds: new Set(),
			inFlightStreamIds: new Set(),
			isRetryBlocked: fail,
			startRound: fail,
		},
		T0,
	);

	assert.deepEqual(result, { tracked: [], started: [] });
});

test("youtube quota: discovery stays inside its daily budget, errors included", () => {
	const budget: TQuotaBudget = { day: "", used: 0 };
	const day1 = new Date("2026-12-09T20:00:00Z");

	// A day of hourly refreshes (search 100 + videos 1) fits; the budget is a
	// small share of the 10,000-unit quota, the rest is for viewer readings.
	for (let refresh = 0; refresh < 24; refresh++) {
		assert.equal(trySpendQuota(budget, 100, day1), true);
		assert.equal(trySpendQuota(budget, 1, day1), true);
	}
	assert.ok(YOUTUBE_NON_CRITICAL_DAILY_UNITS <= 3_000);

	// Spending is counted per attempt, so retries cannot exceed the budget.
	let attempts = 0;
	while (trySpendQuota(budget, 100, day1)) attempts++;
	assert.ok(budget.used <= YOUTUBE_NON_CRITICAL_DAILY_UNITS);
	assert.equal(trySpendQuota(budget, 100, day1), false);
	assert.ok(attempts < 10);

	// Still the same quota day at 07:59 UTC (23:59 Pacific); new day after.
	assert.equal(
		trySpendQuota(budget, 100, new Date("2026-12-10T07:59:00Z")),
		false,
	);
	assert.equal(
		trySpendQuota(budget, 100, new Date("2026-12-10T08:01:00Z")),
		true,
	);
	assert.equal(budget.used, 100);
});

let failed = 0;

for (const [name, fn] of cases) {
	try {
		await fn();
		console.log(`ok   ${name}`);
	} catch (error) {
		failed += 1;
		console.error(`FAIL ${name}`);
		console.error(error);
	}
}

console.log(`\n${cases.length - failed}/${cases.length} passed`);

if (failed > 0) process.exit(1);
