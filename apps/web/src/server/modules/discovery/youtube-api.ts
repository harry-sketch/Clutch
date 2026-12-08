import { env } from "../../../env";
import { type TQuotaBudget, trySpendQuota } from "./youtube-quota";

/**
 * Small YouTube Data API v3 client for the website's discovery and stream
 * pages. Quota (default 10,000 units/day): search.list costs 100 units,
 * videos.list 1 unit per call (up to 50 ids).
 *
 * Every call here is non-critical and spends from a small daily budget
 * (see youtube-quota.ts), so the rest of the quota stays available to
 * checkpoint viewer readings, which use their own client and are never
 * budgeted.
 */

const API_BASE = "https://www.googleapis.com/youtube/v3";
const TIMEOUT_MS = 10_000;
const SEARCH_COST_UNITS = 100;
const VIDEOS_COST_UNITS = 1;
const BUDGET_EXHAUSTED = "nonCriticalBudgetExhausted";

// On globalThis so route handlers bundled separately share one budget.
const globalForQuota = globalThis as typeof globalThis & {
	youtubeNonCriticalQuota?: TQuotaBudget;
};

const quotaBudget: TQuotaBudget = globalForQuota.youtubeNonCriticalQuota ?? {
	day: "",
	used: 0,
};

globalForQuota.youtubeNonCriticalQuota = quotaBudget;

export class YoutubeApiError extends Error {
	constructor(
		message: string,
		readonly status: number | null,
		readonly reason: string | null,
	) {
		super(message);
		this.name = "YoutubeApiError";
	}

	get isQuotaExceeded() {
		return (
			this.reason === "quotaExceeded" ||
			this.reason === "dailyLimitExceeded" ||
			this.reason === BUDGET_EXHAUSTED
		);
	}
}

const callApi = async <T>(
	path: string,
	params: Record<string, string>,
	costUnits: number,
): Promise<T> => {
	const apiKey = env.YOUTUBE_API_KEY;

	if (!apiKey) {
		throw new YoutubeApiError("YOUTUBE_API_KEY is not set", null, null);
	}

	// Counted before the request, so failed calls and retries spend it too.
	if (!trySpendQuota(quotaBudget, costUnits, new Date())) {
		throw new YoutubeApiError(
			`YouTube Data API ${path} skipped: today's discovery budget is used up`,
			null,
			BUDGET_EXHAUSTED,
		);
	}

	const url = new URL(`${API_BASE}/${path}`);

	for (const [key, value] of Object.entries(params)) {
		url.searchParams.set(key, value);
	}

	url.searchParams.set("key", apiKey);

	const response = await fetch(url, {
		signal: AbortSignal.timeout(TIMEOUT_MS),
		cache: "no-store",
	});

	if (!response.ok) {
		let reason: string | null = null;

		try {
			const body = (await response.json()) as {
				error?: { errors?: { reason?: string }[] };
			};
			reason = body.error?.errors?.[0]?.reason ?? null;
		} catch {
			// Non-JSON error body.
		}

		throw new YoutubeApiError(
			`YouTube Data API ${path} responded ${response.status}${reason ? ` (${reason})` : ""}`,
			response.status,
			reason,
		);
	}

	return (await response.json()) as T;
};

type TSearchResponse = {
	items?: { id?: { videoId?: string } }[];
};

/** Live, embeddable video ids, most watched first (search.list: 100 units). */
export const searchLiveVideoIds = async ({
	videoCategoryId,
	maxResults = 25,
}: {
	videoCategoryId?: string;
	maxResults?: number;
}) => {
	const data = await callApi<TSearchResponse>(
		"search",
		{
			part: "id",
			type: "video",
			eventType: "live",
			order: "viewCount",
			// Only streams the stream page can embed. (safeSearch "strict" returns
			// no live results at all, so the default "moderate" applies.)
			videoEmbeddable: "true",
			maxResults: String(maxResults),
			...(videoCategoryId ? { videoCategoryId } : {}),
		},
		SEARCH_COST_UNITS,
	);

	return (data.items ?? [])
		.map((item) => item.id?.videoId)
		.filter((id): id is string => Boolean(id));
};

type TThumbnail = { url?: string; width?: number; height?: number };

type TVideosResponse = {
	items?: {
		id?: string;
		snippet?: {
			title?: string;
			channelTitle?: string;
			categoryId?: string;
			liveBroadcastContent?: string;
			thumbnails?: Record<string, TThumbnail | undefined>;
		};
		liveStreamingDetails?: {
			actualStartTime?: string;
			actualEndTime?: string;
			concurrentViewers?: string;
		};
	}[];
};

export type TYoutubeVideo = {
	videoId: string;
	title: string;
	channelName: string;
	categoryId: string | null;
	thumbnailUrl: string;
	/** True while the broadcast is on air (started, not ended). */
	isLive: boolean;
	/** Concurrent viewers while live; null when YouTube hides the count. */
	viewers: number | null;
	startedAt: Date | null;
};

const fallbackThumbnail = (videoId: string) =>
	`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg`;

/** Snippet + live details for up to 50 videos (videos.list: 1 unit). */
export const getVideos = async (videoIds: string[]) => {
	if (videoIds.length === 0) return [];

	// No maxResults: videos.list does not support it together with `id`.
	const data = await callApi<TVideosResponse>(
		"videos",
		{
			part: "snippet,liveStreamingDetails",
			id: videoIds.slice(0, 50).join(","),
		},
		VIDEOS_COST_UNITS,
	);

	return (data.items ?? []).flatMap((item): TYoutubeVideo[] => {
		if (!item.id || !item.snippet) return [];

		const live = item.liveStreamingDetails;
		const isLive = Boolean(live?.actualStartTime && !live.actualEndTime);
		const viewers = Number(live?.concurrentViewers);
		const thumbnails = item.snippet.thumbnails ?? {};

		return [
			{
				videoId: item.id,
				title: item.snippet.title ?? "Untitled stream",
				channelName: item.snippet.channelTitle ?? "YouTube",
				categoryId: item.snippet.categoryId ?? null,
				thumbnailUrl:
					thumbnails.medium?.url ??
					thumbnails.high?.url ??
					thumbnails.default?.url ??
					fallbackThumbnail(item.id),
				isLive,
				viewers:
					isLive &&
					live?.concurrentViewers !== undefined &&
					Number.isSafeInteger(viewers) &&
					viewers >= 0
						? viewers
						: null,
				startedAt: live?.actualStartTime
					? new Date(live.actualStartTime)
					: null,
			},
		];
	});
};

type TOEmbedResponse = { title?: string; author_name?: string };

/**
 * Title and channel without an API key (YouTube oEmbed). Says nothing about
 * whether the video is live.
 */
export const getOEmbedInfo = async (videoId: string) => {
	const url = new URL("https://www.youtube.com/oembed");
	url.searchParams.set("format", "json");
	url.searchParams.set(
		"url",
		`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
	);

	const response = await fetch(url, {
		signal: AbortSignal.timeout(TIMEOUT_MS),
		cache: "no-store",
	});

	// 401/403: embedding disabled or private; 404: no such video.
	if (!response.ok) return null;

	const data = (await response.json()) as TOEmbedResponse;

	return {
		title: data.title ?? null,
		channelName: data.author_name ?? null,
	};
};
