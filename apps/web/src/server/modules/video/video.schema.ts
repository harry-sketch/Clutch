import type { IVideoObservationBatch } from "@phix/shared";
import z from "zod";

export const VIDEO_FRAME_INTERVAL_MS = 5_000;
export const VIDEO_WINDOW_MS = 30_000;
export const VIDEO_MAX_FRAMES = VIDEO_WINDOW_MS / VIDEO_FRAME_INTERVAL_MS;
export const VIDEO_MAX_BATCH_BYTES = 2 * 1024 * 1024;
export const VIDEO_MAX_FRAME_WIDTH = 640;
export const VIDEO_MAX_FRAME_HEIGHT = 1280;
export const VIDEO_MAX_FRAME_INDEX = 10_000_000;
export const VIDEO_TIMESTAMP_TOLERANCE_MS = 500;
export const VIDEO_MAX_GAP_WINDOW_MS = 24 * 60 * 60 * 1000;
export const VIDEO_MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";
const MAX_DATA_URL_LENGTH =
	JPEG_DATA_URL_PREFIX.length + Math.ceil(VIDEO_MAX_BATCH_BYTES / 3) * 4;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9_.-]{1,128}$/;

type TJpegInspection =
	| { ok: true; byteLength: number; width: number; height: number }
	| { ok: false; error: string };

const isStartOfFrame = (marker: number) =>
	marker >= 0xc0 &&
	marker <= 0xcf &&
	marker !== 0xc4 &&
	marker !== 0xc8 &&
	marker !== 0xcc;

const isStandaloneMarker = (marker: number) =>
	marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7);

export const inspectJpegDataUrl = (dataUrl: string): TJpegInspection => {
	if (!dataUrl.startsWith(JPEG_DATA_URL_PREFIX)) {
		return { ok: false, error: "Frame must be a base64 JPEG data URL" };
	}

	const base64 = dataUrl.slice(JPEG_DATA_URL_PREFIX.length);

	if (base64.length % 4 !== 0 || !BASE64_PATTERN.test(base64)) {
		return { ok: false, error: "Frame data is not valid base64" };
	}

	const bytes = Buffer.from(base64, "base64");
	const { length } = bytes;

	if (
		length < 4 ||
		bytes[0] !== 0xff ||
		bytes[1] !== 0xd8 ||
		bytes[length - 2] !== 0xff ||
		bytes[length - 1] !== 0xd9
	) {
		return { ok: false, error: "Frame data is not a complete JPEG image" };
	}

	let offset = 2;

	while (offset + 4 <= length) {
		if (bytes[offset] !== 0xff) break;

		const marker = bytes[offset + 1] ?? 0;

		if (marker === 0xff) {
			offset += 1;
			continue;
		}

		if (isStandaloneMarker(marker)) {
			offset += 2;
			continue;
		}

		if (marker === 0xda || marker === 0xd9) break;

		const segmentLength = bytes.readUInt16BE(offset + 2);

		if (segmentLength < 2) break;

		if (isStartOfFrame(marker)) {
			if (segmentLength < 7 || offset + 9 > length) break;

			return {
				ok: true,
				byteLength: length,
				height: bytes.readUInt16BE(offset + 5),
				width: bytes.readUInt16BE(offset + 7),
			};
		}

		offset += 2 + segmentLength;
	}

	return { ok: false, error: "Frame data has no readable JPEG frame header" };
};

const timestampSchema = z.string().datetime();

const videoFrameSchema = z
	.object({
		index: z.number().int().min(0).max(VIDEO_MAX_FRAME_INDEX),
		dataUrl: z.string().max(MAX_DATA_URL_LENGTH),
		width: z.number().int().min(1).max(VIDEO_MAX_FRAME_WIDTH),
		height: z.number().int().min(1).max(VIDEO_MAX_FRAME_HEIGHT),
		byteLength: z.number().int().min(1).max(VIDEO_MAX_BATCH_BYTES),
		capturedAt: timestampSchema,
	})
	.strict()
	.superRefine((frame, ctx) => {
		const jpeg = inspectJpegDataUrl(frame.dataUrl);

		if (!jpeg.ok) {
			ctx.addIssue({ code: "custom", path: ["dataUrl"], message: jpeg.error });

			return;
		}

		if (jpeg.byteLength !== frame.byteLength) {
			ctx.addIssue({
				code: "custom",
				path: ["byteLength"],
				message: `byteLength ${frame.byteLength} does not match the decoded image size ${jpeg.byteLength}`,
			});
		}

		if (jpeg.width !== frame.width || jpeg.height !== frame.height) {
			ctx.addIssue({
				code: "custom",
				path: ["width"],
				message: `Declared dimensions ${frame.width}x${frame.height} do not match the image (${jpeg.width}x${jpeg.height})`,
			});
		}
	});

const videoGapSchema = z
	.object({
		startedAt: timestampSchema,
		endedAt: timestampSchema,
		reason: z.enum([
			"ad",
			"paused",
			"behind_live_edge",
			"not_live",
			"not_ready",
			"capture_failed",
			"buffer_full",
			"payload_limit",
		]),
	})
	.strict();

export const createVideoBatchIngestionSchema = z
	.object({
		batchId: z.string().uuid(),
		sessionId: z.string().uuid(),
		platform: z.enum(["youtube", "twitch", "kick"]),
		identifier: z.string().regex(IDENTIFIER_PATTERN),
		windowStart: timestampSchema,
		windowEnd: timestampSchema,
		expectedFrames: z.number().int().min(1),
		frames: z.array(videoFrameSchema).max(VIDEO_MAX_FRAMES),
		gaps: z.array(videoGapSchema).max(VIDEO_MAX_FRAMES),
	})
	.strict()
	.superRefine((batch, ctx) => {
		const issue = (path: (string | number)[], message: string) =>
			ctx.addIssue({ code: "custom", path, message });

		if (
			batch.platform === "youtube" &&
			!YOUTUBE_ID_PATTERN.test(batch.identifier)
		) {
			issue(["identifier"], "Invalid YouTube video identifier");
		}

		const windowStart = Date.parse(batch.windowStart);
		const windowEnd = Date.parse(batch.windowEnd);
		const duration = windowEnd - windowStart;
		const frameCount = batch.frames.length;

		if (duration <= 0) {
			issue(["windowEnd"], "windowEnd must be after windowStart");

			return;
		}

		if (windowEnd > Date.now() + VIDEO_MAX_CLOCK_SKEW_MS) {
			issue(["windowEnd"], "Observation window ends in the future");
		}

		if (frameCount > 0 && duration > VIDEO_WINDOW_MS) {
			issue(
				["windowEnd"],
				`A window containing frames cannot exceed ${VIDEO_WINDOW_MS}ms`,
			);
		}

		if (duration > VIDEO_MAX_GAP_WINDOW_MS) {
			issue(["windowEnd"], "Observation window is too long");
		}

		if (
			Math.abs(batch.expectedFrames - duration / VIDEO_FRAME_INTERVAL_MS) > 1
		) {
			issue(
				["expectedFrames"],
				`expectedFrames is inconsistent with a ${duration}ms window at one frame per ${VIDEO_FRAME_INTERVAL_MS}ms`,
			);
		}

		if (frameCount > batch.expectedFrames) {
			issue(["frames"], "More frames than expectedFrames");
		}

		const seenIndexes = new Set<number>();
		let totalBytes = 0;

		batch.frames.forEach((frame, position) => {
			if (seenIndexes.has(frame.index)) {
				issue(
					["frames", position, "index"],
					`Duplicate frame index ${frame.index}`,
				);
			}

			seenIndexes.add(frame.index);
			totalBytes += frame.byteLength;

			const capturedAt = Date.parse(frame.capturedAt);

			if (
				capturedAt < windowStart - VIDEO_TIMESTAMP_TOLERANCE_MS ||
				capturedAt > windowEnd + VIDEO_TIMESTAMP_TOLERANCE_MS
			) {
				issue(
					["frames", position, "capturedAt"],
					"Frame was captured outside the observation window",
				);
			}
		});

		if (totalBytes > VIDEO_MAX_BATCH_BYTES) {
			issue(
				["frames"],
				`Aggregate image payload ${totalBytes} bytes exceeds ${VIDEO_MAX_BATCH_BYTES} bytes`,
			);
		}

		let previousEnd = windowStart;
		let gapDuration = 0;

		batch.gaps.forEach((gap, position) => {
			const startedAt = Date.parse(gap.startedAt);
			const endedAt = Date.parse(gap.endedAt);

			if (endedAt <= startedAt) {
				issue(
					["gaps", position, "endedAt"],
					"Gap endedAt must be after startedAt",
				);

				return;
			}

			if (startedAt < windowStart || endedAt > windowEnd) {
				issue(["gaps", position], "Gap is outside the observation window");
			}

			if (startedAt < previousEnd) {
				issue(
					["gaps", position, "startedAt"],
					"Gaps must be chronological and must not overlap",
				);
			}

			previousEnd = Math.max(previousEnd, endedAt);
			gapDuration += endedAt - startedAt;
		});

		if (frameCount === batch.expectedFrames && batch.gaps.length > 0) {
			issue(["gaps"], "A batch with every expected frame cannot have gaps");
		}

		if (frameCount < batch.expectedFrames && batch.gaps.length === 0) {
			issue(["gaps"], "Missing frames must be explained by at least one gap");
		}

		if (
			frameCount === 0 &&
			gapDuration < duration - VIDEO_TIMESTAMP_TOLERANCE_MS
		) {
			issue(["gaps"], "A zero-frame batch must have gaps covering the window");
		}
	}) satisfies z.ZodType<IVideoObservationBatch, z.ZodTypeDef, unknown>;

export type TVideoBatchIngestion = z.infer<
	typeof createVideoBatchIngestionSchema
>;
