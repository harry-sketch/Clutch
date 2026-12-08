/**
 * Beat grid. Every cut in the video is placed on this grid so a 128 BPM
 * track lines up when it is dropped in (see README).
 */
export const FPS = 30;
export const BPM = 128;
/** Frames per beat: 30 * 60 / 128 = 14.0625. */
export const FPB = (FPS * 60) / BPM;

/** Absolute frame of a beat (rounded to the nearest frame). */
export const b = (beat: number) => Math.round(beat * FPB);

/** Section boundaries, in beats. One bar = 4 beats. */
export const SECTIONS = {
	coldOpen: [0, 8],
	title: [8, 14],
	panel: [14, 24],
	trade: [24, 36],
	resolve: [36, 46],
	montage: [46, 60],
	cta: [60, 76],
} as const;

export const TOTAL_BEATS = 76;
export const DURATION = b(TOTAL_BEATS);
