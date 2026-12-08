import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TPlatform } from "@phix/shared";
import { env } from "../../../env";

/**
 * Server-side live frame capture: `yt-dlp` resolves the live HLS manifest and
 * `ffmpeg` grabs JPEG frames from the live edge.
 *
 * Requires both binaries on PATH (see nixpacks.toml for Railway). YouTube may
 * bot-block datacenter IPs, so callers must treat a failed capture as
 * "no evidence", never as a negative outcome.
 */

const YT_DLP_TIMEOUT_MS = 30_000;
const FFMPEG_TIMEOUT_MS = 30_000;
const HLS_URL_TTL_MS = 30 * 60 * 1000;
const FRAME_WIDTH = 640;
const YT_DLP = env.YT_DLP_PATH ?? "yt-dlp";
const FFMPEG = env.FFMPEG_PATH ?? "ffmpeg";

export type TCapturedFrame = {
	jpeg: Buffer;
	mimeType: "image/jpeg";
	capturedAt: Date;
};

export type TCaptureResult =
	| { ok: true; frames: TCapturedFrame[] }
	| { ok: false; error: string };

// On globalThis so the instrumentation scheduler and route handlers (bundled
// separately by Next) share URLs resolved at market creation.
const globalForCapture = globalThis as typeof globalThis & {
	hlsUrlCache?: Map<string, { url: string; resolvedAt: number }>;
};

const hlsUrlCache: Map<string, { url: string; resolvedAt: number }> =
	globalForCapture.hlsUrlCache ?? new Map();

globalForCapture.hlsUrlCache = hlsUrlCache;

let toolsAvailable: Promise<boolean> | null = null;

const run = (command: string, args: string[], timeout: number) =>
	new Promise<string>((resolve, reject) => {
		execFile(
			command,
			args,
			{ timeout, maxBuffer: 4 * 1024 * 1024, killSignal: "SIGKILL" },
			(error, stdout, stderr) => {
				if (error) {
					const detail = String(stderr || error.message)
						.trim()
						.split("\n")
						.slice(-3)
						.join(" | ");

					reject(new Error(`${command} failed: ${detail}`));
					return;
				}

				resolve(String(stdout));
			},
		);
	});

/** Checks once per process whether yt-dlp and ffmpeg are installed. */
export const isFrameCaptureAvailable = () => {
	toolsAvailable ??= Promise.all([
		run(YT_DLP, ["--version"], 10_000),
		run(FFMPEG, ["-version"], 10_000),
	])
		.then(() => true)
		.catch((error: unknown) => {
			console.warn(
				"[capture] yt-dlp/ffmpeg not available; server frame capture disabled",
				error instanceof Error ? error.message : error,
			);

			return false;
		});

	return toolsAvailable;
};

export const getStreamPageUrl = (platform: TPlatform, identifier: string) => {
	const id = encodeURIComponent(identifier);

	switch (platform) {
		case "youtube":
			return `https://www.youtube.com/watch?v=${id}`;
		case "twitch":
			return `https://www.twitch.tv/${id}`;
		case "kick":
			return `https://kick.com/${id}`;
	}
};

const resolveHlsUrl = async (pageUrl: string, forceRefresh: boolean) => {
	const cached = hlsUrlCache.get(pageUrl);

	if (
		!forceRefresh &&
		cached &&
		Date.now() - cached.resolvedAt < HLS_URL_TTL_MS
	) {
		return cached.url;
	}

	const output = await run(
		YT_DLP,
		[
			"--no-warnings",
			"--no-playlist",
			// Only ever capture the live edge. A finished stream (VOD) would
			// otherwise yield frames from the start of the recording, stamped
			// with the current time. Non-live videos print no URL and fail.
			"--match-filter",
			"is_live",
			"-f",
			// YouTube live often only offers video-only HLS renditions (no
			// muxed "best"), so prefer a video-only stream; audio is unused.
			"bestvideo[height<=720]/best[height<=720]/bestvideo/best",
			"-g",
			pageUrl,
		],
		YT_DLP_TIMEOUT_MS,
	);

	const url = output
		.split("\n")
		.map((line) => line.trim())
		.find((line) => line.startsWith("http"));

	if (!url) {
		throw new Error("yt-dlp returned no stream URL (stream not live?)");
	}

	hlsUrlCache.set(pageUrl, { url, resolvedAt: Date.now() });

	return url;
};

const grabFrames = async (mediaUrl: string, count: number) => {
	const dir = await mkdtemp(join(tmpdir(), "clutch-frames-"));

	try {
		const filters =
			count > 1 ? `fps=1/2,scale=${FRAME_WIDTH}:-2` : `scale=${FRAME_WIDTH}:-2`;

		// The request time is the closest honest timestamp for a live-edge frame.
		const capturedAt = new Date();

		await run(
			FFMPEG,
			[
				"-hide_banner",
				"-loglevel",
				"error",
				"-live_start_index",
				"-1",
				"-i",
				mediaUrl,
				"-vf",
				filters,
				"-frames:v",
				String(count),
				"-q:v",
				"4",
				join(dir, "frame-%02d.jpg"),
			],
			FFMPEG_TIMEOUT_MS,
		);

		const files = (await readdir(dir))
			.filter((file) => file.endsWith(".jpg"))
			.sort();

		if (files.length === 0) {
			throw new Error("ffmpeg produced no frames");
		}

		return Promise.all(
			files.map(
				async (file, index): Promise<TCapturedFrame> => ({
					jpeg: await readFile(join(dir, file)),
					mimeType: "image/jpeg",
					capturedAt: new Date(capturedAt.getTime() + index * 2_000),
				}),
			),
		);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
};

/**
 * Captures `count` frames (1-3) from the live edge of a stream.
 * Never throws; failures are returned as `{ ok: false }`.
 */
export const captureLiveFrames = async ({
	platform,
	identifier,
	count = 1,
}: {
	platform: TPlatform;
	identifier: string;
	count?: number;
}): Promise<TCaptureResult> => {
	if (!(await isFrameCaptureAvailable())) {
		return { ok: false, error: "yt-dlp/ffmpeg not installed" };
	}

	const pageUrl = getStreamPageUrl(platform, identifier);
	const frameCount = Math.min(Math.max(1, Math.floor(count)), 3);

	for (const forceRefresh of [false, true]) {
		try {
			const mediaUrl = await resolveHlsUrl(pageUrl, forceRefresh);

			return { ok: true, frames: await grabFrames(mediaUrl, frameCount) };
		} catch (error) {
			hlsUrlCache.delete(pageUrl);

			if (forceRefresh) {
				const message = error instanceof Error ? error.message : String(error);

				console.warn("[capture] live frame capture failed", {
					platform,
					identifier,
					error: message,
				});

				return { ok: false, error: message };
			}
		}
	}

	return { ok: false, error: "unreachable" };
};

export const toDataUrl = (mimeType: string, base64: string) =>
	`data:${mimeType};base64,${base64}`;
