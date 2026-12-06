import type { IVideoFrame, IVideoObservationBatch } from "@phix/shared";

// A real 64x36 baseline JPEG, so the validator is exercised against genuine encoder output.
export const REAL_JPEG_BASE64 =
	"/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAQKADAAQAAAABAAAAJAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAJABAAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMACQkJCQkJEAkJEBYQEBAWHhYWFhYeJh4eHh4eJi4mJiYmJiYuLi4uLi4uLjc3Nzc3N0BAQEBASEhISEhISEhISP/bAEMBCwwMEhESHxERH0szKjNLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS//dAAQABP/aAAwDAQACEQMRAD8AzvFfxK1G5upLLQn8i3QlfNX7747g9h6Y5rzG6vr2+fzLyaSZvWRix/WqlLTAvf2Xqf8Az6zf9+2/wo/svU/+fWb/AL9t/hX0hGT5a/QVyWt+MbfRL42MsDyMFDblYAc/WvEp5lVqS5YQu/UxVRvRI8bOmakoybaYD/cb/CqbKyNtcFT6EYNeux/EfTmcCW3mRe5BBx+HFdlPaadrFqrXESTRyKGUsOcEZBB6itJ4+pTa9tTsvUbqNbo+erTUL6wfzLGeSFvWNiv8q9U8J/Ey9juY7DxAwlhchRPjDIT03Y4I9e9ee+JNIXRdVezjYtGQHQnrtPY/SsGvUhNTipR2ZonfU//Q8Vpavanpt3pN9Lp96hSSJsH39CPY9qo0wPpxSwhBUZO0YGcdvWvEvGEd9JrIN55PnOoASIk7V/h3FgOTXXL8RNLVQv2ebgAfw/41534g1C01XU3vbSNo1cDIfklu56mvCy/DVadRucbGFOLT1O+0fSPD6xifVUso2AGEExc/Vstt/ACt++8YaBp8eI5hMwGAkPP69BXhGBRXXPL1OXNUk2W6d92amsapPrN+99OApbAVR0VR0FZdFXNPsLnU72KwtFLyysFUfXufYd69CMVFKMdjRI//0fVda8OaPr8Yj1OASFeFccOv0Yc/h0r538Z+HLHw9diGxaRlP/PQg/yAr6kr56+KH/IQSgDymiiimAUUUUAdl4Q8P2Wv3hgvGkVR/wA8yAf1Br6I0Twvovh5T/ZsIV2GGkb5nP4n+QwK8T+Gv/ISNfRtID//2Q==";
export const REAL_JPEG_WIDTH = 64;
export const REAL_JPEG_HEIGHT = 36;

const JPEG_PREFIX = "data:image/jpeg;base64,";

export const toDataUrl = (bytes: Uint8Array) =>
	`${JPEG_PREFIX}${Buffer.from(bytes).toString("base64")}`;

/** Builds a structurally valid JPEG of an exact size, padded with comment segments. */
export const createJpegBytes = (
	width: number,
	height: number,
	byteLength = 64,
) => {
	const header = [
		0xff,
		0xd8,
		0xff,
		0xe0,
		0x00,
		0x10,
		0x4a,
		0x46,
		0x49,
		0x46,
		0x00,
		0x01,
		0x01,
		0x00,
		0x00,
		0x01,
		0x00,
		0x01,
		0x00,
		0x00,
		0xff,
		0xc0,
		0x00,
		0x0b,
		0x08,
		height >> 8,
		height & 0xff,
		width >> 8,
		width & 0xff,
		0x01,
		0x01,
		0x11,
		0x00,
	];
	const bytes = new Uint8Array(Math.max(byteLength, header.length + 2));

	bytes.set(header);

	let offset = header.length;
	let remaining = bytes.length - 2 - offset;

	while (remaining > 0) {
		// A lone leftover byte cannot form a segment, so fold it into this one.
		const size = remaining <= 65_537 ? remaining : 60_000;

		if (size < 4) break;

		bytes[offset] = 0xff;
		bytes[offset + 1] = 0xfe;
		bytes[offset + 2] = (size - 2) >> 8;
		bytes[offset + 3] = (size - 2) & 0xff;
		offset += size;
		remaining -= size;
	}

	bytes[bytes.length - 2] = 0xff;
	bytes[bytes.length - 1] = 0xd9;

	return bytes;
};

export const WINDOW_START = Date.now() - 120_000;

export const at = (offsetMs: number) =>
	new Date(WINDOW_START + offsetMs).toISOString();

export const createFrame = (
	index: number,
	offsetMs: number,
	overrides: Partial<IVideoFrame> = {},
): IVideoFrame => {
	const bytes = Buffer.from(REAL_JPEG_BASE64, "base64");

	return {
		index,
		dataUrl: `${JPEG_PREFIX}${REAL_JPEG_BASE64}`,
		width: REAL_JPEG_WIDTH,
		height: REAL_JPEG_HEIGHT,
		byteLength: bytes.length,
		capturedAt: at(offsetMs),
		...overrides,
	};
};

export const createSizedFrame = (
	index: number,
	offsetMs: number,
	byteLength: number,
): IVideoFrame => ({
	index,
	dataUrl: toDataUrl(createJpegBytes(640, 360, byteLength)),
	width: 640,
	height: 360,
	byteLength,
	capturedAt: at(offsetMs),
});

const BASE = {
	batchId: "3f2b8c1e-6a4d-4e2b-9c1a-7d5e8f0a1b2c",
	sessionId: "9a7c5e3b-1d2f-4a6b-8c0d-2e4f6a8b0c1d",
	platform: "youtube",
	identifier: "jfKfPfyJRdk",
} as const;

/** Complete 30s window: six frames, no gaps. */
export const createCompleteBatch = (
	overrides: Partial<IVideoObservationBatch> = {},
): IVideoObservationBatch => ({
	...BASE,
	windowStart: at(0),
	windowEnd: at(30_000),
	expectedFrames: 6,
	frames: [0, 1, 2, 3, 4, 5].map((slot) =>
		createFrame(slot, slot * 5_000 + 12),
	),
	gaps: [],
	...overrides,
});

/** Complete window with a paused stretch and a missed tick. */
export const createGappedBatch = (): IVideoObservationBatch =>
	createCompleteBatch({
		frames: [createFrame(6, 8), createFrame(7, 15_010), createFrame(8, 20_004)],
		gaps: [
			{ startedAt: at(5_000), endedAt: at(15_000), reason: "paused" },
			{ startedAt: at(25_000), endedAt: at(30_000), reason: "capture_failed" },
		],
	});

/** Partial window emitted when capture stopped 12s in. */
export const createPartialBatch = (): IVideoObservationBatch =>
	createCompleteBatch({
		windowEnd: at(12_000),
		expectedFrames: 3,
		frames: [createFrame(0, 5), createFrame(1, 5_009), createFrame(2, 10_003)],
	});

/** Zero-frame batch covering 90s during which no capture tick fired. */
export const createExtendedGapBatch = (): IVideoObservationBatch =>
	createCompleteBatch({
		windowStart: at(30_000),
		windowEnd: at(120_000),
		expectedFrames: 18,
		frames: [],
		gaps: [
			{ startedAt: at(30_000), endedAt: at(120_000), reason: "capture_failed" },
		],
	});
