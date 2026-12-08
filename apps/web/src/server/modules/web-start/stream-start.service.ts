import { env } from "../../../env";
import { isYoutubeVideoId } from "../../../lib/youtube";
import { getYoutubeVideoInfo } from "../discovery/youtube-discovery.service";
import { ROUNDS_CONFIG } from "../rounds/rounds.config";
import { roundCheckpoint, selectTrackedStreams } from "../rounds/rounds.logic";
import {
	getLatestRounds,
	getRoundCandidates,
	isRoundsSchemaReady,
	isStreamStartsReady,
} from "../rounds/rounds.repository";
import { getRoundsWalletStatus, startRoundNow } from "../rounds/rounds.service";
import { isAutoRoundsEnabled, roundsState } from "../rounds/rounds.state";
import { findStream } from "../stream/stream.repository";
import { findOrCreateStream } from "../stream/stream.service";
import {
	countOpenMarkets,
	getLastRoundStartByUser,
	insertStreamStart,
} from "./stream-start.repository";

/**
 * "Start markets" from the website, for people without the Chrome extension.
 *
 * A press records an interest signal (`web_stream_starts`) and starts round 1
 * through the rounds service, so automatic rounds then keep the stream going
 * every ~10 minutes while it has interest (PHIX_AUTO_ROUNDS_ENABLED). With
 * the flag off it creates a single round and nothing chains.
 */

/** Minimum time between two round starts by the same user. */
export const START_COOLDOWN_MS = 2 * 60 * 1000;

export type TStartBlockReason =
	| "invalid"
	| "not_live"
	| "unavailable"
	| "cooldown"
	| "capacity"
	| "wallet_low"
	| "wallet_unknown"
	| "busy";

export type TStartResult =
	| { status: "started"; roundNumber: number }
	| { status: "generating" }
	| { status: "existing" }
	| {
			status: "blocked";
			reason: TStartBlockReason;
			message: string;
			retryInSecs?: number;
	  };

const blocked = (
	reason: TStartBlockReason,
	message: string,
	retryInSecs?: number,
): TStartResult => ({ status: "blocked", reason, message, retryInSecs });

// On globalThis so route handlers bundled separately share it.
const globalForStarts = globalThis as typeof globalThis & {
	webStartUsers?: Set<string>;
};

/** Users with a start request being processed (double clicks, parallel tabs). */
const usersStarting: Set<string> = globalForStarts.webStartUsers ?? new Set();

globalForStarts.webStartUsers = usersStarting;

let schemaReady = false;

const isSchemaReady = async () => {
	schemaReady ||=
		(await isRoundsSchemaReady()) && (await isStreamStartsReady());
	return schemaReady;
};

/** True when the stream has a round whose checkpoint has not passed, or open markets. */
const hasCurrentMarkets = async (streamId: string) => {
	const latest = (await getLatestRounds([streamId])).get(streamId);

	if (latest && roundCheckpoint(latest).getTime() > Date.now()) return true;

	return (await countOpenMarkets(streamId)) > 0;
};

/** Streams currently getting rounds (same selection as the scheduler). */
const getTrackedStreamIds = async (now: Date) => {
	const candidates = await getRoundCandidates(
		new Date(now.getTime() - ROUNDS_CONFIG.interestWindowMs),
	);

	const offline = new Set(
		[...roundsState.offlineUntil]
			.filter(([, until]) => until > now.getTime())
			.map(([streamId]) => streamId),
	);

	return new Set(
		selectTrackedStreams(candidates, now, offline).map(
			(stream) => stream.streamId,
		),
	);
};

export const startMarketsFromWeb = async ({
	userId,
	videoId,
}: {
	userId: string;
	videoId: string;
}): Promise<TStartResult> => {
	if (!isYoutubeVideoId(videoId)) {
		return blocked("invalid", "That doesn't look like a YouTube video id.");
	}

	if (usersStarting.has(userId)) {
		return blocked("busy", "Your previous request is still being processed.");
	}

	usersStarting.add(userId);

	try {
		return await startForUser(userId, videoId);
	} finally {
		usersStarting.delete(userId);
	}
};

const startForUser = async (
	userId: string,
	videoId: string,
): Promise<TStartResult> => {
	if (!(await isSchemaReady())) {
		console.error(
			"[web-start] Database migrations 0013/0014 are not applied; run `bun run db:migrate`.",
		);
		return blocked(
			"unavailable",
			"Starting markets from the website isn't available right now.",
		);
	}

	const info = await getYoutubeVideoInfo(videoId);

	// Only a definite answer from the API blocks here; without the key (or
	// when the API fails) the round's own capture decides whether it is live.
	if (info && (!info.exists || info.isLive === false)) {
		return blocked(
			"not_live",
			"This video isn't live right now. Pick a stream that's on air.",
		);
	}

	const stream = await findOrCreateStream(
		"youtube",
		videoId,
		info?.title,
		info?.channelName,
	);

	const now = new Date();
	const autoRounds = isAutoRoundsEnabled();

	if (roundsState.inFlight.has(stream.id)) return { status: "generating" };

	if (await hasCurrentMarkets(stream.id)) {
		// Watching an active stream keeps its rounds going (if it is tracked:
		// renewing interest never takes another stream's place).
		if (autoRounds && roundsState.tracked.has(stream.id)) {
			await insertStreamStart({
				streamId: stream.id,
				userId,
				startedRound: false,
			});
		}

		return { status: "existing" };
	}

	const lastStart = await getLastRoundStartByUser(userId);
	const sinceLast = lastStart ? now.getTime() - lastStart.getTime() : null;

	if (sinceLast !== null && sinceLast < START_COOLDOWN_MS) {
		const retryInSecs = Math.ceil((START_COOLDOWN_MS - sinceLast) / 1000);

		return blocked(
			"cooldown",
			`You just started markets on another stream. Try again in ${retryInSecs}s.`,
			retryInSecs,
		);
	}

	const tracked = await getTrackedStreamIds(now);

	if (
		!tracked.has(stream.id) &&
		tracked.size >= ROUNDS_CONFIG.maxTrackedStreams
	) {
		return blocked(
			"capacity",
			"Market capacity full — try an active stream from the Live markets list.",
		);
	}

	const walletLow = blocked(
		"wallet_low",
		"Server wallet low — new markets are paused until it's topped up.",
	);

	const wallet = await getRoundsWalletStatus();

	if (wallet === "low") return walletLow;

	if (wallet === "unknown") {
		return blocked(
			"wallet_unknown",
			"Couldn't check the server wallet. Try again in a minute.",
		);
	}

	const result = await startRoundNow({
		streamId: stream.id,
		platform: "youtube",
		identifier: videoId,
		lastInterestAt: now,
	});

	if (result.kind === "in_flight") return { status: "generating" };
	if (result.kind === "wait") return { status: "existing" };
	// Another start reserved the remaining funds in the meantime.
	if (result.kind === "wallet_low") return walletLow;

	// Recorded once the round is under way: it is the interest signal that
	// keeps rounds coming (auto rounds) and the user's cooldown.
	await insertStreamStart({ streamId: stream.id, userId, startedRound: true });

	console.info("[web-start] Round started from the website", {
		streamId: stream.id,
		videoId,
		roundNumber: result.roundNumber,
		autoRounds,
	});

	return { status: "started", roundNumber: result.roundNumber };
};

/** Polled by the stream page while markets are being created. */
export const getWebStartStatus = async (videoId: string) => {
	const stream = await findStream("youtube", videoId);
	const now = Date.now();
	const offlineUntil = stream ? roundsState.offlineUntil.get(stream.id) : null;

	return {
		autoRounds: isAutoRoundsEnabled(),
		viewerMarketsAvailable: Boolean(env.YOUTUBE_API_KEY),
		generating: stream ? roundsState.inFlight.has(stream.id) : false,
		// Step of the round being created (null when none, or on another instance).
		phase: stream ? (roundsState.creationPhase.get(stream.id) ?? null) : null,
		// The latest start found the stream offline (no viewer reading, no frame).
		offlineRetryAt:
			offlineUntil && offlineUntil > now ? new Date(offlineUntil) : null,
		tracked: stream ? roundsState.tracked.has(stream.id) : false,
	};
};
