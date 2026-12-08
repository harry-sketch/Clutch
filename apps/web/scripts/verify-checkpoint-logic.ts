/**
 * Checks for the pure checkpoint-market rules.
 * Run: `bun scripts/verify-checkpoint-logic.ts` (from apps/web).
 */
import assert from "node:assert/strict";
import {
	buildCheckpointMarketText,
	buildViewerMarket,
	CHECKPOINT_OBSERVE_DELAY_SECS,
	CHECKPOINT_RESOLUTION_GRACE_MS,
	CHECKPOINT_TRADING_DURATION_SECS,
	CHECKPOINT_WINDOW_MS,
	checkpointResolutionEligibleAt,
	computeObserveAt,
	computeViewerTarget,
	formatObservationTime,
	freeCheckpointSlots,
	isCheckpointCaptureDue,
	isMarketOpen,
	isVisualEvidenceAutoApprovable,
	isWithinCheckpointWindow,
	parseCheckpointDraftQuestion,
	pickVisualDraft,
	planCheckpointMarkets,
	resolveViewerOutcome,
	selectCheckpointEvidenceFrames,
	selectResolutionDetailFrames,
	stripObservationTime,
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

test("open-market guard: one open market per type, retries fill only the gap", () => {
	const open = (
		marketType: "legacy" | "visual_checkpoint" | "viewer_count",
	) => ({
		marketType,
		status: "active" as const,
		expiresAt: tradingClose,
		observeAt: marketType === "legacy" ? null : observeAt,
	});
	const drafts = [gameDrafts["GTA V"]];
	const plan = (slots: { visual: boolean; viewer: boolean }) =>
		planCheckpointMarkets({
			drafts,
			hasBaselineFrames: true,
			recentVisualQuestions: [],
			viewers: 497,
			slots,
		});

	assert.deepEqual(freeCheckpointSlots([], T0), { visual: true, viewer: true });

	// Both created: a repeated or concurrent cycle has nothing left to create.
	const full = freeCheckpointSlots(
		[open("visual_checkpoint"), open("viewer_count")],
		T0,
	);
	assert.deepEqual(full, { visual: false, viewer: false });
	assert.deepEqual(plan(full), { visual: null, viewer: null });

	// Partial failure (only the viewer market was created): the retry may add
	// the visual market but never a second viewer market, and vice versa.
	const viewerOnly = freeCheckpointSlots([open("viewer_count")], T0);
	assert.deepEqual(viewerOnly, { visual: true, viewer: false });
	assert.equal(plan(viewerOnly).visual, drafts[0]);
	assert.equal(plan(viewerOnly).viewer, null);

	const visualOnly = freeCheckpointSlots([open("visual_checkpoint")], T0);
	assert.equal(plan(visualOnly).visual, null);
	assert.equal(plan(visualOnly).viewer?.targetViewers, 522);

	// Past the checkpoint (or resolved) the slot is free again.
	assert.deepEqual(
		freeCheckpointSlots(
			[
				open("visual_checkpoint"),
				{ ...open("viewer_count"), status: "resolved" },
			],
			at(1),
		),
		{ visual: true, viewer: true },
	);
	assert.deepEqual(freeCheckpointSlots([open("legacy")], T0), {
		visual: false,
		viewer: false,
	});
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

test("observation time: exact seconds, 24-hour UTC, independent of server timezone", () => {
	assert.equal(
		formatObservationTime(new Date("2026-12-08T16:39:35.000Z")),
		"16:39:35 UTC on December 8, 2026",
	);
	// Zero-padded morning hours; an offset input is still printed in UTC.
	assert.equal(
		formatObservationTime(new Date("2026-12-08T09:00:05+05:30")),
		"03:30:05 UTC on December 8, 2026",
	);
	// Midnight is 00, never 24 or 12, and the date rolls over with it.
	assert.equal(
		formatObservationTime(new Date("2026-12-09T00:00:00.000Z")),
		"00:00:00 UTC on December 9, 2026",
	);
	assert.equal(
		formatObservationTime(new Date("2026-12-08T23:59:59.000Z")),
		"23:59:59 UTC on December 8, 2026",
	);
	// Month and year rollover.
	assert.equal(
		formatObservationTime(new Date("2027-01-01T00:00:09.000Z")),
		"00:00:09 UTC on January 1, 2027",
	);
	assert.equal(
		formatObservationTime(new Date("2026-12-08T12:00:59.000Z")),
		"12:00:59 UTC on December 8, 2026",
	);
	// Sub-second precision is kept, never rounded away.
	assert.equal(
		formatObservationTime(new Date("2026-12-08T16:39:35.250Z")),
		"16:39:35.250 UTC on December 8, 2026",
	);
});

test("market text: viewer question and criteria use the exact observeAt", () => {
	const when = new Date("2026-12-08T16:39:35.000Z");
	const draft = buildViewerMarket(497);
	const text = buildCheckpointMarketText(
		{ marketType: "viewer_count", ...draft },
		when,
	);

	assert.equal(draft.targetViewers, 522);
	assert.equal(
		text.question,
		"Will this stream have at least 522 concurrent viewers at 16:39:35 UTC on December 8, 2026?",
	);
	assert.ok(
		text.resolutionCriteria.includes(
			"Scheduled observation time: 16:39:35 UTC on December 8, 2026. Evidence window: 16:39:35 UTC on December 8, 2026 to 16:39:55 UTC on December 8, 2026, inclusive (20 seconds).",
		),
	);
	assert.ok(text.resolutionCriteria.includes("first successful reading"));
	assert.ok(text.resolutionCriteria.includes("manual review"));
	assert.ok(!/10-minute|10 min/i.test(text.question + text.resolutionCriteria));
});

test("market text: visual question and criteria use the exact observeAt", () => {
	// Window crosses midnight UTC.
	const when = new Date("2026-12-08T23:59:50.000Z");
	const text = buildCheckpointMarketText(
		{
			marketType: "visual_checkpoint",
			question:
				"At the 10-minute mark, will the scoreboard show 3 or more for the home team?",
			resolutionCriteria:
				"Resolves YES if the checkpoint screenshot at the 10-minute mark shows 3 or more. Resolves NO if it shows fewer.",
		},
		when,
	);

	assert.equal(
		text.question,
		"Will the scoreboard show 3 or more for the home team at 23:59:50 UTC on December 8, 2026?",
	);
	assert.ok(
		text.resolutionCriteria.includes(
			"Evidence window: 23:59:50 UTC on December 8, 2026 to 00:00:10 UTC on December 9, 2026, inclusive (20 seconds).",
		),
	);
	assert.ok(text.resolutionCriteria.includes("Server-captured screenshots"));
	assert.ok(text.resolutionCriteria.includes("requires manual approval"));
	assert.ok(text.resolutionCriteria.includes("actual capture time"));
	assert.ok(!/10-minute/i.test(text.question + text.resolutionCriteria));
});

test("market text: draft shape is validated, odd drafts still get the time", () => {
	assert.equal(
		parseCheckpointDraftQuestion("at the 10-minute mark will X be shown ? "),
		"X be shown",
	);
	assert.equal(parseCheckpointDraftQuestion("Will X be shown?"), null);
	assert.equal(
		parseCheckpointDraftQuestion("At the 10-minute mark, will ?"),
		null,
	);
	assert.equal(
		buildCheckpointMarketText(
			{
				marketType: "visual_checkpoint",
				question: "Will X be shown?",
				resolutionCriteria: "Resolves YES if X.",
			},
			new Date("2026-12-08T16:39:35.000Z"),
		).question,
		"Will X be shown at 16:39:35 UTC on December 8, 2026?",
	);
});

test("market text, persisted observeAt and capture schedule share one timestamp", () => {
	const text = buildCheckpointMarketText(
		{ marketType: "viewer_count", ...buildViewerMarket(100) },
		observeAt,
	);
	const windowEnd = at(CHECKPOINT_WINDOW_MS);

	assert.equal(CHECKPOINT_WINDOW_MS, 20_000);
	assert.ok(text.question.endsWith(`at ${formatObservationTime(observeAt)}?`));
	assert.ok(
		text.resolutionCriteria.includes(
			`Evidence window: ${formatObservationTime(observeAt)} to ${formatObservationTime(windowEnd)}`,
		),
	);
	// The scheduler opens and closes capture on exactly those two instants.
	assert.equal(isCheckpointCaptureDue(observeAt, at(-1)), false);
	assert.equal(isCheckpointCaptureDue(observeAt, observeAt), true);
	assert.equal(isCheckpointCaptureDue(observeAt, windowEnd), true);
	assert.equal(
		isCheckpointCaptureDue(observeAt, at(CHECKPOINT_WINDOW_MS + 1)),
		false,
	);
	assert.equal(isWithinCheckpointWindow(windowEnd, observeAt), true);
});

const draft = (state: string) => ({
	question: `At the 10-minute mark, will ${state}?`,
	onChainName: state.slice(0, 60),
	resolutionCriteria: `Resolves YES if the checkpoint screenshot shows ${state}. Resolves NO if it does not.`,
});

const gameDrafts = {
	"GTA V": draft("the player's wanted level be at least three stars"),
	Valorant: draft("the round score show 7 or more for the attacking team"),
	Minecraft: draft("the health bar show 6 or more full hearts"),
	Racing: draft("the race position indicator show 3rd or better"),
};

test("generation plan: frames + viewers give one visual and one viewer market", () => {
	for (const [game, visual] of Object.entries(gameDrafts)) {
		const plan = planCheckpointMarkets({
			drafts: [visual, draft("the minimap be visible")],
			hasBaselineFrames: true,
			recentVisualQuestions: [],
			viewers: 497,
		});

		assert.equal(plan.visual, visual, game);
		assert.equal(plan.viewer?.targetViewers, 522, game);

		const when = new Date("2026-12-08T16:39:35.000Z");
		const questions = [
			buildCheckpointMarketText(
				{ marketType: "visual_checkpoint", ...visual },
				when,
			).question,
			buildCheckpointMarketText(
				// biome-ignore lint/style/noNonNullAssertion: asserted above
				{ marketType: "viewer_count", ...plan.viewer! },
				when,
			).question,
		];

		assert.notEqual(questions[0], questions[1]);
		for (const question of questions) {
			assert.ok(
				question.endsWith(" at 16:39:35 UTC on December 8, 2026?"),
				question,
			);
		}
	}
});

test("generation plan: a missing source never produces a fabricated market", () => {
	const drafts = [gameDrafts["GTA V"]];
	const base = { drafts, recentVisualQuestions: [] };

	// Viewer data but no gameplay frames: viewer market only, even if the
	// model returned drafts.
	const noFrames = planCheckpointMarkets({
		...base,
		hasBaselineFrames: false,
		viewers: 300,
	});
	assert.equal(noFrames.visual, null);
	assert.equal(noFrames.viewer?.targetViewers, 315);

	// Frames but no viewer reading: visual only; null is never read as zero.
	const noViewers = planCheckpointMarkets({
		...base,
		hasBaselineFrames: true,
		viewers: null,
	});
	assert.equal(noViewers.visual, drafts[0]);
	assert.equal(noViewers.viewer, null);

	// Below the noise floor is skipped, not rounded up.
	assert.equal(
		planCheckpointMarkets({ ...base, hasBaselineFrames: true, viewers: 9 })
			.viewer,
		null,
	);

	// Neither source, or frames with no usable draft: nothing.
	assert.deepEqual(
		planCheckpointMarkets({
			...base,
			hasBaselineFrames: false,
			viewers: null,
		}),
		{ visual: null, viewer: null },
	);
	assert.equal(
		planCheckpointMarkets({
			drafts: [],
			recentVisualQuestions: [],
			hasBaselineFrames: true,
			viewers: null,
		}).visual,
		null,
	);
});

test("generation plan: repeated cycles do not repeat a recent visual question", () => {
	const wanted = gameDrafts["GTA V"];
	const cash = draft("the cash counter show $50,000 or more");
	const stored = buildCheckpointMarketText(
		{ marketType: "visual_checkpoint", ...wanted },
		new Date("2026-12-08T16:39:35.000Z"),
	).question;

	assert.equal(
		stripObservationTime(stored),
		"Will the player's wanted level be at least three stars?",
	);
	assert.equal(stripObservationTime("Will X happen?"), "Will X happen?");
	// Markets stored before the UTC change keep their IST text and still dedupe.
	assert.equal(
		stripObservationTime(
			"Will X happen at 10:09:35 PM IST on December 8, 2026?",
		),
		"Will X happen?",
	);

	// The stored (timestamped) question blocks the same draft next cycle,
	// regardless of case or punctuation; the next candidate is used instead.
	assert.equal(pickVisualDraft([wanted, cash], [stored]), cash);
	assert.equal(
		pickVisualDraft(
			[draft("The player's WANTED level be at least three stars")],
			[stored],
		),
		null,
	);
	// A different threshold on the same indicator is a different question.
	const fourStars = draft("the player's wanted level be at least four stars");
	assert.equal(pickVisualDraft([fourStars], [stored]), fourStars);
	assert.equal(pickVisualDraft([wanted], []), wanted);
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
