/**
 * Checks for the pure checkpoint-market rules.
 * Run: `bun scripts/verify-checkpoint-logic.ts` (from apps/web).
 */
import assert from "node:assert/strict";
import {
	buildViewerMarket,
	CHECKPOINT_OBSERVE_DELAY_SECS,
	CHECKPOINT_RESOLUTION_GRACE_MS,
	CHECKPOINT_TRADING_DURATION_SECS,
	CHECKPOINT_WINDOW_MS,
	checkpointResolutionEligibleAt,
	computeObserveAt,
	computeViewerTarget,
	isCheckpointCaptureDue,
	isMarketOpen,
	isVisualEvidenceAutoApprovable,
	isWithinCheckpointWindow,
	resolveViewerOutcome,
	selectCheckpointEvidenceFrames,
	selectResolutionDetailFrames,
	validateVisualCheckpointVerdict,
} from "../src/server/modules/market/checkpoint";

const cases: [string, () => void][] = [];
const test = (name: string, fn: () => void) => cases.push([name, fn]);

const T0 = new Date("2026-12-08T12:00:00.000Z");
const tradingClose = new Date(
	T0.getTime() + CHECKPOINT_TRADING_DURATION_SECS * 1000,
);
const observeAt = computeObserveAt(tradingClose);
const at = (offsetMs: number) => new Date(observeAt.getTime() + offsetMs);

test("timeline: trading closes at T0+9m, checkpoint at T0+10m", () => {
	assert.equal(CHECKPOINT_TRADING_DURATION_SECS, 540);
	assert.equal(CHECKPOINT_OBSERVE_DELAY_SECS, 60);
	assert.equal(observeAt.getTime() - T0.getTime(), 10 * 60 * 1000);
	assert.ok(CHECKPOINT_RESOLUTION_GRACE_MS > CHECKPOINT_WINDOW_MS);
	assert.equal(
		checkpointResolutionEligibleAt(observeAt).getTime(),
		observeAt.getTime() + CHECKPOINT_RESOLUTION_GRACE_MS,
	);
});

test("checkpoint window is inclusive and bounded", () => {
	assert.equal(isWithinCheckpointWindow(at(-1), observeAt), false);
	assert.equal(isWithinCheckpointWindow(at(0), observeAt), true);
	assert.equal(
		isWithinCheckpointWindow(at(CHECKPOINT_WINDOW_MS), observeAt),
		true,
	);
	assert.equal(
		isWithinCheckpointWindow(at(CHECKPOINT_WINDOW_MS + 1), observeAt),
		false,
	);
	assert.equal(
		isWithinCheckpointWindow(new Date(Number.NaN), observeAt),
		false,
	);
	assert.equal(isCheckpointCaptureDue(observeAt, at(-1000)), false);
	assert.equal(isCheckpointCaptureDue(observeAt, at(5000)), true);
	assert.equal(
		isCheckpointCaptureDue(observeAt, at(CHECKPOINT_WINDOW_MS + 1)),
		false,
	);
});

test("open-market guard: legacy uses expiresAt, checkpoint uses observeAt", () => {
	const legacy = {
		marketType: "legacy" as const,
		status: "active" as const,
		expiresAt: tradingClose,
		observeAt: null,
	};
	const checkpoint = {
		...legacy,
		marketType: "visual_checkpoint" as const,
		observeAt,
	};
	const between = new Date(tradingClose.getTime() + 30_000);

	assert.equal(isMarketOpen(legacy, between), false);
	assert.equal(isMarketOpen(checkpoint, between), true);
	assert.equal(isMarketOpen(checkpoint, at(1)), false);
	assert.equal(isMarketOpen({ ...checkpoint, status: "resolved" }, T0), false);
});

test("viewer target: integer ceil of +5%, always above baseline", () => {
	assert.equal(computeViewerTarget(100), 105);
	assert.equal(computeViewerTarget(1000), 1050);
	assert.equal(computeViewerTarget(101), 107); // 106.05 -> 107
	assert.equal(computeViewerTarget(10), 11); // 10.5 -> 11
	assert.equal(computeViewerTarget(1), 2);
	assert.equal(computeViewerTarget(0), 1);
	assert.equal(computeViewerTarget(12_345, 1000), 13_580); // +10%: 13579.5 -> 13580
	assert.throws(() => computeViewerTarget(-1));
	assert.throws(() => computeViewerTarget(1.5));
	assert.throws(() => computeViewerTarget(100, 0));
});

test("viewer market text is deterministic and fits on-chain", () => {
	const market = buildViewerMarket(12_345);
	assert.equal(market.targetViewers, 12_963);
	assert.ok(market.question.startsWith("At the 10-minute mark"));
	assert.ok(market.question.includes("12,963"));
	assert.ok(Buffer.byteLength(market.onChainName, "utf8") <= 64);
	assert.ok(
		Buffer.byteLength(buildViewerMarket(999_999_999).onChainName) <= 64,
	);
});

test("viewer resolution: >= target YES, below NO, missing NEEDS_REVIEW", () => {
	const base = { targetViewers: 105, observeAt };
	assert.equal(
		resolveViewerOutcome({
			...base,
			observedViewers: 105,
			observedAt: at(3000),
		}).outcome,
		"YES",
	);
	assert.equal(
		resolveViewerOutcome({
			...base,
			observedViewers: 104,
			observedAt: at(3000),
		}).outcome,
		"NO",
	);
	assert.equal(
		resolveViewerOutcome({ ...base, observedViewers: null, observedAt: null })
			.outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		resolveViewerOutcome({
			...base,
			observedViewers: 500,
			observedAt: at(CHECKPOINT_WINDOW_MS + 5000),
		}).outcome,
		"NEEDS_REVIEW",
	);
});

const frames = [
	{
		id: "11111111-1111-4111-8111-111111111111",
		capturedAt: at(2000),
		source: "server" as const,
	},
	{
		id: "22222222-2222-4222-8222-222222222222",
		capturedAt: at(4000),
		source: "extension" as const,
	},
	{
		id: "33333333-3333-4333-8333-333333333333",
		capturedAt: at(-30_000),
		source: "server" as const,
	},
];

test("evidence selection prefers server frames inside the window", () => {
	assert.deepEqual(
		selectCheckpointEvidenceFrames(frames, observeAt).map((f) => f.id),
		[frames[0]?.id],
	);
	assert.deepEqual(
		selectCheckpointEvidenceFrames(frames.slice(1), observeAt).map((f) => f.id),
		[frames[1]?.id],
	);
	assert.deepEqual(
		selectCheckpointEvidenceFrames(frames.slice(2), observeAt),
		[],
	);
});

test("visual verdict validation never turns uncertainty into NO", () => {
	const verdict = {
		subjectIdentified: true,
		absenceProven: false,
		outcome: "YES" as const,
		frameIds: [frames[0]?.id ?? ""],
		reasoning: "Scoreboard reads 3-1",
		uncertainty: "low",
	};

	assert.equal(
		validateVisualCheckpointVerdict(verdict, frames, observeAt).outcome,
		"YES",
	);
	// The frame shows a different team than the question names.
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, subjectIdentified: false },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, outcome: "CANNOT_DETERMINE" },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, frameIds: [] },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, frameIds: ["44444444-4444-4444-8444-444444444444"] },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, outcome: "NO", frameIds: [frames[2]?.id ?? ""] },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
	assert.equal(
		validateVisualCheckpointVerdict(
			{ ...verdict, frameIds: [frames[0]?.id ?? "", frames[0]?.id ?? ""] },
			frames,
			observeAt,
		).outcome,
		"NEEDS_REVIEW",
	);
});

test("visual verdict: plain YES and NO pass with a cited in-window frame", () => {
	const verdict = {
		subjectIdentified: true,
		absenceProven: false,
		frameIds: [frames[0]?.id ?? ""],
		reasoning: "Scoreboard reads HOME 3 - 1 AWAY",
		uncertainty: "low",
	};

	for (const outcome of ["YES", "NO"] as const) {
		const result = validateVisualCheckpointVerdict(
			{ ...verdict, outcome },
			frames,
			observeAt,
		);
		assert.equal(result.outcome, outcome);
		assert.deepEqual(result.evidenceIds, [frames[0]?.id]);
	}
});

test("visual verdict: only explicitly proven absence resolves to NO", () => {
	const absent = {
		subjectIdentified: false,
		absenceProven: true,
		outcome: "NO" as const,
		frameIds: [frames[0]?.id ?? ""],
		reasoning: "Sharp camera-only scene; criteria say NO if no gameplay",
		uncertainty: "low",
	};
	const outcomeOf = (verdict: typeof absent | object) =>
		validateVisualCheckpointVerdict(
			{ ...absent, ...verdict },
			frames,
			observeAt,
		).outcome;

	assert.equal(outcomeOf({}), "NO");
	// Subject off-screen / obscured / unidentified, absence not proven.
	assert.equal(outcomeOf({ absenceProven: false }), "NEEDS_REVIEW");
	// Absence can never support YES.
	assert.equal(outcomeOf({ outcome: "YES" }), "NEEDS_REVIEW");
	assert.equal(outcomeOf({ outcome: "CANNOT_DETERMINE" }), "NEEDS_REVIEW");
	// Evidence rules still apply to an absence-based NO.
	assert.equal(outcomeOf({ frameIds: [] }), "NEEDS_REVIEW");
	assert.equal(outcomeOf({ frameIds: [frames[2]?.id ?? ""] }), "NEEDS_REVIEW");
	// Extension-only evidence is still never auto-approved.
	assert.equal(outcomeOf({ frameIds: [frames[1]?.id ?? ""] }), "NO");
	assert.equal(
		isVisualEvidenceAutoApprovable([frames[1]?.id ?? ""], frames, observeAt),
		false,
	);
});

test("resolution details: all baseline frames, checkpoint frames capped", () => {
	const ids = (prefix: string, count: number) =>
		Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` }));
	const baseline = ids("b", 2);
	const checkpoint = ids("c", 5);
	const shown = (evidence: string[], base = baseline) =>
		selectResolutionDetailFrames(base, checkpoint, new Set(evidence)).map(
			(frame) => frame.id,
		);

	assert.deepEqual(shown([]), ["b0", "b1", "c0", "c1", "c2"]);
	assert.deepEqual(shown(["c4"]), ["b0", "b1", "c4"]);
	assert.deepEqual(shown(["c0", "c1", "c3", "c4"]), [
		"b0",
		"b1",
		"c0",
		"c1",
		"c3",
	]);
	assert.deepEqual(shown([], ids("b", 4)).length, 4 + 3);
	assert.deepEqual(shown([], []), ["c0", "c1", "c2"]);
	assert.deepEqual(
		selectResolutionDetailFrames(baseline, [], new Set<string>()).length,
		2,
	);
});

test("auto-approval requires server frames in the window", () => {
	assert.equal(
		isVisualEvidenceAutoApprovable([frames[0]?.id ?? ""], frames, observeAt),
		true,
	);
	assert.equal(
		isVisualEvidenceAutoApprovable([frames[1]?.id ?? ""], frames, observeAt),
		false,
	);
	assert.equal(
		isVisualEvidenceAutoApprovable([frames[2]?.id ?? ""], frames, observeAt),
		false,
	);
	assert.equal(isVisualEvidenceAutoApprovable([], frames, observeAt), false);
});

let failed = 0;

for (const [name, fn] of cases) {
	try {
		fn();
		console.log(`ok   ${name}`);
	} catch (error) {
		failed++;
		console.error(`FAIL ${name}\n`, error);
	}
}

console.log(`\n${cases.length - failed}/${cases.length} passed`);
process.exit(failed > 0 ? 1 : 0);
