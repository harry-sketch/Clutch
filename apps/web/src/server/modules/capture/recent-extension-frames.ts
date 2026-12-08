/**
 * In-memory cache of the most recent frames the extension uploaded per
 * stream. Used only as a fallback baseline for market generation when
 * server-side capture fails; never persisted and never used to resolve.
 */

const MAX_FRAMES = 3;
const MAX_AGE_MS = 60_000;

type TRecentFrame = { dataUrl: string; capturedAt: Date };

const globalForFrames = globalThis as typeof globalThis & {
	recentExtensionFrames?: Map<string, TRecentFrame[]>;
};

const store: Map<string, TRecentFrame[]> =
	globalForFrames.recentExtensionFrames ?? new Map();

globalForFrames.recentExtensionFrames = store;

export const rememberExtensionFrames = (
	streamId: string,
	frames: { dataUrl: string; capturedAt: string }[],
) => {
	const latest = frames
		.map((frame) => ({
			dataUrl: frame.dataUrl,
			capturedAt: new Date(frame.capturedAt),
		}))
		.filter((frame) => Number.isFinite(frame.capturedAt.getTime()))
		.sort((a, b) => a.capturedAt.getTime() - b.capturedAt.getTime())
		.slice(-MAX_FRAMES);

	if (latest.length > 0) {
		store.set(streamId, latest);
	}
};

export const getRecentExtensionFrames = (streamId: string, now = new Date()) =>
	(store.get(streamId) ?? []).filter(
		(frame) => now.getTime() - frame.capturedAt.getTime() <= MAX_AGE_MS,
	);
