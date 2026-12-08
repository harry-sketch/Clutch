import { env } from "../../../env";

/**
 * Concurrent viewer counts from the YouTube Data API v3
 * (`videos.list?part=liveStreamingDetails`, 1 quota unit per call; the default
 * quota is 10,000 units/day). Server-side only: extension-scraped counts are
 * never used for resolution.
 */

const YOUTUBE_API_TIMEOUT_MS = 10_000;

export type TViewerReading =
	| { status: "live"; viewers: number; readAt: Date }
	| { status: "not_live"; readAt: Date }
	| { status: "unavailable"; error: string };

let warnedMissingKey = false;

export const isViewerCountAvailable = () => {
	if (env.YOUTUBE_API_KEY) return true;

	if (!warnedMissingKey) {
		warnedMissingKey = true;
		console.info(
			"[viewers] YOUTUBE_API_KEY is not set; viewer-count markets are disabled",
		);
	}

	return false;
};

type TVideosListResponse = {
	items?: {
		liveStreamingDetails?: {
			actualStartTime?: string;
			actualEndTime?: string;
			concurrentViewers?: string;
		};
	}[];
};

export const getConcurrentViewers = async (
	videoId: string,
): Promise<TViewerReading> => {
	const apiKey = env.YOUTUBE_API_KEY;

	if (!apiKey) {
		return { status: "unavailable", error: "YOUTUBE_API_KEY is not set" };
	}

	const url = new URL("https://www.googleapis.com/youtube/v3/videos");
	url.searchParams.set("part", "liveStreamingDetails");
	url.searchParams.set("id", videoId);
	url.searchParams.set("key", apiKey);

	try {
		const response = await fetch(url, {
			signal: AbortSignal.timeout(YOUTUBE_API_TIMEOUT_MS),
			cache: "no-store",
		});

		if (!response.ok) {
			return {
				status: "unavailable",
				error: `YouTube Data API responded ${response.status}`,
			};
		}

		const data = (await response.json()) as TVideosListResponse;
		const details = data.items?.[0]?.liveStreamingDetails;
		const readAt = new Date();

		if (!details?.actualStartTime || details.actualEndTime) {
			return { status: "not_live", readAt };
		}

		const viewers = Number(details.concurrentViewers);

		if (
			details.concurrentViewers === undefined ||
			!Number.isSafeInteger(viewers) ||
			viewers < 0
		) {
			return {
				status: "unavailable",
				error: "concurrentViewers missing from the response",
			};
		}

		return { status: "live", viewers, readAt };
	} catch (error) {
		return {
			status: "unavailable",
			error: error instanceof Error ? error.message : String(error),
		};
	}
};
