/**
 * YouTube video ids and links. Pure module: shared by the browser (paste a
 * live URL) and the server (validating ids before any lookup).
 */

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export const isYoutubeVideoId = (value: string) => VIDEO_ID_PATTERN.test(value);

const YOUTUBE_HOSTS = new Set([
	"youtube.com",
	"www.youtube.com",
	"m.youtube.com",
	"music.youtube.com",
	"youtube-nocookie.com",
	"www.youtube-nocookie.com",
]);

/** Path prefixes whose next segment is the video id (youtube.com/live/<id>, …). */
const ID_PATH_PREFIXES = new Set(["live", "embed", "shorts", "v"]);

/**
 * Video id from a pasted YouTube link or a bare id: watch?v=, youtu.be/,
 * /live/, /embed/, /shorts/. Null for anything else (channel pages included:
 * they need the video link of the live stream).
 */
export const parseYoutubeVideoId = (input: string): string | null => {
	const value = input.trim();

	if (isYoutubeVideoId(value)) return value;

	let url: URL;

	try {
		url = new URL(
			/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`,
		);
	} catch {
		return null;
	}

	const host = url.hostname.toLowerCase();
	const segments = url.pathname.split("/").filter(Boolean);

	let candidate: string | null | undefined = null;

	if (host === "youtu.be") {
		candidate = segments[0];
	} else if (YOUTUBE_HOSTS.has(host)) {
		if (segments[0] === "watch") {
			candidate = url.searchParams.get("v");
		} else if (segments[0] && ID_PATH_PREFIXES.has(segments[0])) {
			candidate = segments[1];
		}
	}

	return candidate && isYoutubeVideoId(candidate) ? candidate : null;
};

export const youtubeStreamPath = (videoId: string) =>
	`/streams/youtube/${encodeURIComponent(videoId)}`;
