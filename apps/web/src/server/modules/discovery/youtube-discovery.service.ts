import { env } from "../../../env";
import { MIN_BASELINE_VIEWERS } from "../market/checkpoint";
import {
	getOEmbedInfo,
	getVideos,
	searchLiveVideoIds,
	type TYoutubeVideo,
	YoutubeApiError,
} from "./youtube-api";

/**
 * "Live on YouTube" discovery for the home page, cached in memory so the
 * search quota stays bounded no matter how many people load the page.
 *
 * Each refresh runs 2 search.list calls (200 units: the general most-watched
 * list plus one category, alternating Gaming / Sports) and 1 videos.list
 * call (1 unit). With a 30-minute cache that is at most 48 refreshes, about
 * 9,650 units a day, and only when the home page is actually being loaded.
 */

const DISCOVERY_TTL_MS = 30 * 60 * 1000;
/** After a failed refresh (quota, network), wait this long before retrying. */
const DISCOVERY_ERROR_BACKOFF_MS = 10 * 60 * 1000;
/** Quota errors only reset at midnight Pacific; don't hammer the API. */
const DISCOVERY_QUOTA_BACKOFF_MS = 60 * 60 * 1000;
/** An empty (but successful) refresh is retried sooner than a full one. */
const DISCOVERY_EMPTY_TTL_MS = 5 * 60 * 1000;
const DISCOVERY_MAX_STREAMS = 12;

const CATEGORY_ROTATION = [
	{ id: "20", label: "Gaming" },
	{ id: "17", label: "Sports" },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
	"1": "Film",
	"2": "Autos",
	"10": "Music",
	"15": "Animals",
	"17": "Sports",
	"19": "Travel",
	"20": "Gaming",
	"22": "People",
	"23": "Comedy",
	"24": "Entertainment",
	"25": "News",
	"26": "How-to",
	"27": "Education",
	"28": "Tech",
};

export type TDiscoveredStream = {
	videoId: string;
	title: string;
	channelName: string;
	thumbnailUrl: string;
	viewers: number;
	category: string | null;
	startedAt: Date | null;
};

type TDiscoveryCache = {
	streams: TDiscoveredStream[];
	fetchedAt: number;
	/** When the next refresh may run (TTL on success, back-off on failure). */
	refreshAfter: number;
	lastError: string | null;
	rotation: number;
	refreshing: Promise<void> | null;
};

// On globalThis so route handlers bundled separately share one cache.
const globalForDiscovery = globalThis as typeof globalThis & {
	youtubeDiscovery?: TDiscoveryCache;
	youtubeVideoInfo?: Map<string, { at: number; info: TVideoInfo }>;
};

const cache: TDiscoveryCache = globalForDiscovery.youtubeDiscovery ?? {
	streams: [],
	fetchedAt: 0,
	refreshAfter: 0,
	lastError: null,
	rotation: 0,
	refreshing: null,
};

globalForDiscovery.youtubeDiscovery = cache;

const refreshDiscovery = async () => {
	const category =
		CATEGORY_ROTATION[cache.rotation % CATEGORY_ROTATION.length] ??
		CATEGORY_ROTATION[0];

	cache.rotation += 1;

	try {
		const results = await Promise.allSettled([
			searchLiveVideoIds({}),
			searchLiveVideoIds({ videoCategoryId: category.id }),
		]);

		const ids = [
			...new Set(
				results.flatMap((result) =>
					result.status === "fulfilled" ? result.value : [],
				),
			),
		];

		const failures = results.filter(
			(result): result is PromiseRejectedResult => result.status === "rejected",
		);

		// Both searches failed: keep what we had and back off.
		if (ids.length === 0 && failures.length > 0) {
			throw failures[0]?.reason;
		}

		const videos = await getVideos(ids);

		cache.streams = videos
			.filter(
				(video): video is TYoutubeVideo & { viewers: number } =>
					video.isLive &&
					video.viewers !== null &&
					video.viewers >= MIN_BASELINE_VIEWERS,
			)
			.sort((a, b) => b.viewers - a.viewers)
			.slice(0, DISCOVERY_MAX_STREAMS)
			.map((video) => ({
				videoId: video.videoId,
				title: video.title,
				channelName: video.channelName,
				thumbnailUrl: video.thumbnailUrl,
				viewers: video.viewers,
				category: video.categoryId
					? (CATEGORY_LABELS[video.categoryId] ?? null)
					: null,
				startedAt: video.startedAt,
			}));

		cache.fetchedAt = Date.now();
		cache.refreshAfter =
			cache.fetchedAt +
			(cache.streams.length > 0 ? DISCOVERY_TTL_MS : DISCOVERY_EMPTY_TTL_MS);
		cache.lastError = null;

		console.info("[discovery] Refreshed live YouTube streams", {
			searched: ids.length,
			kept: cache.streams.length,
			category: category.label,
			partialFailure: failures.length > 0,
		});
	} catch (error) {
		const quota = error instanceof YoutubeApiError && error.isQuotaExceeded;

		cache.lastError = error instanceof Error ? error.message : String(error);
		cache.refreshAfter =
			Date.now() +
			(quota ? DISCOVERY_QUOTA_BACKOFF_MS : DISCOVERY_ERROR_BACKOFF_MS);

		console.error("[discovery] Live YouTube refresh failed", {
			error: cache.lastError,
			retryInMs: cache.refreshAfter - Date.now(),
		});
	}
};

/**
 * Cached live YouTube streams. Never throws: without YOUTUBE_API_KEY it
 * reports `enabled: false`; on API errors it serves the last good list (or an
 * empty one) and retries after a back-off.
 */
export const getDiscoveredStreams = async () => {
	if (!env.YOUTUBE_API_KEY) {
		return { enabled: false as const, streams: [], fetchedAt: null };
	}

	if (Date.now() >= cache.refreshAfter) {
		cache.refreshing ??= refreshDiscovery().finally(() => {
			cache.refreshing = null;
		});
	}

	if (cache.refreshing && cache.fetchedAt === 0) {
		// First load: wait for the list instead of showing an empty section.
		await cache.refreshing;
	}

	return {
		enabled: true as const,
		streams: cache.streams,
		fetchedAt: cache.fetchedAt ? new Date(cache.fetchedAt) : null,
		unavailable: cache.streams.length === 0 && cache.lastError !== null,
	};
};

export type TVideoInfo = {
	title: string | null;
	channelName: string | null;
	/** null: unknown (no API key). */
	isLive: boolean | null;
	viewers: number | null;
	/** false when YouTube has no such (public) video. */
	exists: boolean;
};

const VIDEO_INFO_TTL_MS = 60_000;
const VIDEO_INFO_MAX_ENTRIES = 500;

const videoInfoCache: Map<string, { at: number; info: TVideoInfo }> =
	globalForDiscovery.youtubeVideoInfo ?? new Map();

globalForDiscovery.youtubeVideoInfo = videoInfoCache;

/**
 * Title, channel, live status and viewers of one video: videos.list with the
 * API key (1 unit), else oEmbed (title and channel only). Cached for a
 * minute; null when neither source answered.
 */
export const getYoutubeVideoInfo = async (
	videoId: string,
): Promise<TVideoInfo | null> => {
	const cached = videoInfoCache.get(videoId);

	if (cached && Date.now() - cached.at < VIDEO_INFO_TTL_MS) return cached.info;

	let info: TVideoInfo | null = null;

	if (env.YOUTUBE_API_KEY) {
		try {
			const [video] = await getVideos([videoId]);

			info = video
				? {
						title: video.title,
						channelName: video.channelName,
						isLive: video.isLive,
						viewers: video.viewers,
						exists: true,
					}
				: {
						title: null,
						channelName: null,
						isLive: false,
						viewers: null,
						exists: false,
					};
		} catch (error) {
			console.warn("[discovery] videos.list failed; falling back to oEmbed", {
				videoId,
				error: error instanceof Error ? error.message : String(error),
			});
		}
	}

	if (!info) {
		try {
			const oembed = await getOEmbedInfo(videoId);

			info = oembed
				? { ...oembed, isLive: null, viewers: null, exists: true }
				: null;
		} catch {
			info = null;
		}
	}

	if (info) {
		if (videoInfoCache.size >= VIDEO_INFO_MAX_ENTRIES) videoInfoCache.clear();
		videoInfoCache.set(videoId, { at: Date.now(), info });
	}

	return info;
};
