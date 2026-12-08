import { Easing, interpolate } from "remotion";
import { FPB } from "../beat";

export const clamp = {
	extrapolateLeft: "clamp",
	extrapolateRight: "clamp",
} as const;

/** 0→1 between two frames with an ease-out. */
export const ramp = (
	frame: number,
	from: number,
	to: number,
	ease: (t: number) => number = Easing.out(Easing.cubic),
) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: ease });

/** Exponential decay pulse that fires at `at` (frames). */
export const pulse = (frame: number, at: number, decay = 5) =>
	frame < at ? 0 : Math.exp(-(frame - at) / decay);

/** Beat-synced pulse: fires on every beat (local frames). */
export const beatPulse = (frame: number, decay = 4, every = 1) => {
	const period = FPB * every;
	const t = frame % period;
	return Math.exp(-t / decay);
};

/** Beat number (float) for a local frame. */
export const beatOf = (frame: number) => frame / FPB;

/** Frame for a local beat number. */
export const fOf = (beat: number) => beat * FPB;

/** Overshooting slam: big → 1 with a little bounce. */
export const slam = (frame: number, at: number, from = 2.4, dur = 7) => {
	if (frame < at) return from;
	const t = Math.min(1, (frame - at) / dur);
	const e = Easing.out(Easing.back(2.2))(t);
	return from + (1 - from) * e;
};
