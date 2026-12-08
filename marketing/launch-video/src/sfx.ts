/**
 * Sound-effect cue sheet. Every cue is placed in beats on the same 128 BPM
 * grid as the cuts (absolute beats, see SECTIONS in beat.ts). The sounds are
 * synthesized by scripts/make-sfx.mjs into public/sfx/.
 */
export type Sfx =
	| "impact"
	| "boom"
	| "whoosh"
	| "swish"
	| "click"
	| "tick"
	| "pop"
	| "glitch"
	| "shutter"
	| "chime"
	| "coin"
	| "scan";

export interface Cue {
	beat: number;
	sfx: Sfx;
	volume: number;
}

const cue = (beat: number, sfx: Sfx, volume = 0.6): Cue => ({
	beat,
	sfx,
	volume,
});
const range = (from: number, to: number, step: number) =>
	Array.from(
		{ length: Math.round((to - from) / step) + 1 },
		(_, i) => from + i * step,
	);

export const CUES: Cue[] = [
	// 1. Cold open (0–8): tiles pop in, chat flies, counter spins, quotes slam.
	cue(0, "boom", 0.55),
	...range(0, 3.5, 0.5).map((b) => cue(b, "pop", 0.35)),
	...range(1.5, 5.5, 1).map((b) => cue(b, "swish", 0.25)),
	cue(3, "impact", 0.35),
	...range(3.25, 5.75, 0.25).map((b) => cue(b, "tick", 0.16)),
	cue(5.5, "glitch", 0.4),
	cue(5.75, "glitch", 0.45),
	cue(6, "impact", 0.65),
	cue(7, "impact", 0.55),
	cue(7.5, "impact", 0.55),

	// 2. Title slam (8–14): one hit per word, big hit on the lockup.
	...[8, 9, 10, 11].map((b) => cue(b, "impact", 0.6)),
	cue(12, "boom", 0.6),
	cue(12, "glitch", 0.3),
	cue(13.6, "whoosh", 0.55),

	// 3. Side panel (14–24): slide in, AI scan, market drops.
	cue(14, "swish", 0.45),
	cue(14.1, "whoosh", 0.35),
	cue(15.5, "scan", 0.4),
	cue(17, "pop", 0.3),
	cue(19, "impact", 0.6),
	cue(19, "chime", 0.25),
	cue(23.6, "whoosh", 0.5),

	// 4. Trade (24–36): odds snap, select, tap, confirm, countdown race.
	...range(25, 27, 1).map((b) => cue(b, "tick", 0.22)),
	cue(26, "click", 0.55),
	cue(27.75, "click", 0.7),
	cue(28.5, "impact", 0.55),
	cue(28.5, "chime", 0.45),
	cue(29.85, "whoosh", 0.45),
	cue(30, "impact", 0.45),
	...range(30.5, 33, 0.5).map((b) => cue(b, "tick", 0.3)),
	...range(33.25, 35.25, 0.25).map((b) => cue(b, "tick", 0.34)),
	cue(35.5, "impact", 0.6),
	cue(35.7, "whoosh", 0.45),

	// 5. Resolve (36–46): trading closed, checkpoint shutter, RESOLVED: YES, payout.
	cue(36, "boom", 0.55),
	cue(38.4, "shutter", 0.75),
	cue(39, "pop", 0.35),
	cue(40, "chime", 0.35),
	cue(41, "boom", 0.6),
	cue(41, "glitch", 0.3),
	cue(43, "swish", 0.35),
	...range(43.25, 44.5, 0.125).map((b) => cue(b, "coin", 0.3)),
	cue(44.6, "chime", 0.5),
	cue(44.6, "impact", 0.4),
	cue(45.7, "whoosh", 0.5),

	// 6. Montage (46–60): rounds stack, feed flips, 4 streams, rapid rounds.
	...[46, 47, 48, 49].map((b) => cue(b, "impact", 0.45)),
	cue(49.8, "whoosh", 0.45),
	cue(51, "swish", 0.4),
	cue(52, "swish", 0.4),
	cue(53.7, "whoosh", 0.45),
	...[54, 55, 56].map((b) => cue(b, "impact", 0.5)),
	...[58, 58.5, 59, 59.5].map((b) => cue(b, "glitch", 0.45)),
	...[58, 58.5, 59, 59.5].map((b) => cue(b, "impact", 0.35)),

	// 7. CTA (60–76): logo, tagline, chain, button.
	cue(60, "boom", 0.65),
	cue(62, "impact", 0.5),
	cue(63, "impact", 0.55),
	cue(64, "swish", 0.35),
	cue(66, "impact", 0.45),
	cue(66, "chime", 0.4),
];

export const SFX_LENGTH_SECONDS: Record<Sfx, number> = {
	impact: 0.9,
	boom: 1.8,
	whoosh: 0.5,
	swish: 0.22,
	click: 0.06,
	tick: 0.08,
	pop: 0.14,
	glitch: 0.3,
	shutter: 0.4,
	chime: 0.9,
	coin: 0.1,
	scan: 1.6,
};
