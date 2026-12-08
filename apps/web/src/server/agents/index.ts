import { TRPCError } from "@trpc/server";
import {
	insertMarketFrames,
	type TInsertMarketFrame,
} from "../modules/capture/frame.repository";
import { captureLiveFrames } from "../modules/capture/frame-capture";
import { getRecentExtensionFrames } from "../modules/capture/recent-extension-frames";
import {
	getConcurrentViewers,
	isViewerCountAvailable,
} from "../modules/capture/youtube-viewers";
import { getRecentChatMessages } from "../modules/chat/chat.repository";
import { upsertStreamInsights } from "../modules/insights/stream-insights.repository";
import {
	buildViewerMarket,
	CHECKPOINT_TRADING_DURATION_SECS,
	computeObserveAt,
	isMarketOpen,
	MIN_BASELINE_VIEWERS,
} from "../modules/market/checkpoint";
import {
	getMarketsByStreamId,
	insertMarket,
} from "../modules/market/market.repository";
import { findStreamKeyById } from "../modules/stream/stream.repository";
import { createMarket, getMarket, prepareMarketParams } from "../solana/market";
import type { TMarket } from "./schemas";
import { app } from "./workflow";

type TCreatedMarket = TMarket["markets"][number] &
	Awaited<ReturnType<typeof createMarket>> & {
		marketType: "visual_checkpoint" | "viewer_count";
		observeAt: string;
	};

type TBaselineFrame = {
	dataUrl: string;
	capturedAt: Date;
	source: "server" | "extension";
};

const MAX_MARKETS_PER_GENERATION = 3;
const BASELINE_FRAME_COUNT = 2;
const VISUAL_RESOLUTION_SOURCE =
	"Single server-captured livestream screenshot at the 10-minute checkpoint";

const generatingStreams = new Set<string>();

const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";

/** Current screen for the market agent: server capture, else recent extension frames. */
const captureBaselineFrames = async (
	stream: NonNullable<Awaited<ReturnType<typeof findStreamKeyById>>>,
): Promise<TBaselineFrame[]> => {
	const capture = await captureLiveFrames({
		platform: stream.platform,
		identifier: stream.identifier,
		count: BASELINE_FRAME_COUNT,
	});

	if (capture.ok) {
		return capture.frames.map((frame) => ({
			dataUrl: `${JPEG_DATA_URL_PREFIX}${frame.jpeg.toString("base64")}`,
			capturedAt: frame.capturedAt,
			source: "server",
		}));
	}

	return getRecentExtensionFrames(stream.id).map((frame) => ({
		...frame,
		source: "extension",
	}));
};

const toStoredFrame = (
	marketId: string,
	frame: TBaselineFrame,
): TInsertMarketFrame | null => {
	if (!frame.dataUrl.startsWith(JPEG_DATA_URL_PREFIX)) return null;

	return {
		marketId,
		kind: "baseline",
		source: frame.source,
		capturedAt: frame.capturedAt,
		mimeType: "image/jpeg",
		imageBase64: frame.dataUrl.slice(JPEG_DATA_URL_PREFIX.length),
	};
};

const createCheckpointMarket = async ({
	streamId,
	market,
	marketType,
	baselineFrames = [],
	baselineViewers = null,
	targetViewers = null,
}: {
	streamId: string;
	market: Omit<TMarket["markets"][number], "expiresAt">;
	marketType: "visual_checkpoint" | "viewer_count";
	/** Every frame the generator saw, kept so reviewers can audit the question. */
	baselineFrames?: TBaselineFrame[];
	baselineViewers?: number | null;
	targetViewers?: number | null;
}): Promise<TCreatedMarket | null> => {
	const params = prepareMarketParams(market, CHECKPOINT_TRADING_DURATION_SECS);

	const onChainMarket = await createMarket(
		params.name,
		params.durationSecs,
		params.initialPriceBps,
		params.depositUsdc,
	);

	const marketAccount = await getMarket(onChainMarket.marketPda);

	if (!marketAccount) {
		throw new Error("Created on-chain market not found");
	}

	// Trading closes at the on-chain endTs; the checkpoint is derived from it.
	const expiresAt = new Date(marketAccount.endTs.toNumber() * 1000);
	const observeAt = computeObserveAt(expiresAt);

	const insertedMarket = await insertMarket({
		streamId,
		question: market.question,
		onChainName: market.onChainName,
		expiresAt,
		resolutionCriteria: market.resolutionCriteria,
		resolutionSource: market.resolutionSource,
		marketId: String(onChainMarket.marketId),
		marketPda: onChainMarket.marketPda,
		signature: onChainMarket.signature,
		marketType,
		observeAt,
		baselineViewers,
		targetViewers,
	});

	if (!insertedMarket) return null;

	const storedFrames = baselineFrames
		.map((frame) => toStoredFrame(insertedMarket.id, frame))
		.filter((frame): frame is TInsertMarketFrame => frame !== null);

	if (storedFrames.length > 0) {
		try {
			await insertMarketFrames(storedFrames);
		} catch (error) {
			console.error("[markets] Failed to store baseline frame", {
				marketId: insertedMarket.id,
				error,
			});
		}
	}

	return {
		...market,
		...onChainMarket,
		expiresAt: expiresAt.toISOString(),
		marketType,
		observeAt: observeAt.toISOString(),
	};
};

export const executeInsightsGeneration = async (streamId: string) => {
	const stream = await findStreamKeyById(streamId);

	if (!stream) {
		throw new Error("Stream not found");
	}

	const [existingMarkets, baselineFrames] = await Promise.all([
		getMarketsByStreamId(streamId),
		captureBaselineFrames(stream),
	]);

	const result = await app.invoke({
		streamId,
		existingMarkets: existingMarkets.map((market) => ({
			onChainName: market.onChainName,
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
			resolutionSource: market.resolutionSource,
			expiresAt: market.expiresAt.toISOString(),
		})),
		baselineFrames: baselineFrames.map((frame) => ({
			dataUrl: frame.dataUrl,
			capturedAt: frame.capturedAt.toISOString(),
		})),
	});

	await upsertStreamInsights({
		streamId,
		analysis: result.analysis,
	});

	const createdMarkets: TCreatedMarket[] = [];

	for (const draft of result.checkpointMarkets ?? []) {
		console.info("[markets] Visual draft", {
			streamId,
			question: draft.question,
			visibleElement: draft.visibleElement,
			currentState: draft.currentState,
		});

		if (createdMarkets.length >= MAX_MARKETS_PER_GENERATION) break;

		try {
			const created = await createCheckpointMarket({
				streamId: result.streamId,
				market: {
					question: draft.question,
					onChainName: draft.onChainName,
					resolutionCriteria: draft.resolutionCriteria,
					resolutionSource: VISUAL_RESOLUTION_SOURCE,
				},
				marketType: "visual_checkpoint",
				baselineFrames,
			});

			if (created) createdMarkets.push(created);
		} catch (error) {
			console.error("Market creation failed:", draft.question, error);
		}
	}

	if (
		createdMarkets.length < MAX_MARKETS_PER_GENERATION &&
		stream.platform === "youtube" &&
		isViewerCountAvailable()
	) {
		const reading = await getConcurrentViewers(stream.identifier);

		if (reading.status === "live" && reading.viewers >= MIN_BASELINE_VIEWERS) {
			const viewerMarket = buildViewerMarket(reading.viewers);

			try {
				const created = await createCheckpointMarket({
					streamId: result.streamId,
					market: viewerMarket,
					marketType: "viewer_count",
					baselineViewers: reading.viewers,
					targetViewers: viewerMarket.targetViewers,
				});

				if (created) createdMarkets.push(created);
			} catch (error) {
				console.error("Market creation failed:", viewerMarket.question, error);
			}
		} else {
			console.info("[markets] Skipping viewer market", {
				streamId,
				reading,
			});
		}
	}

	return {
		analysis: result.analysis,
		markets: createdMarkets,
	};
};

const hasOpenMarket = async (streamId: string) => {
	const existingMarkets = await getMarketsByStreamId(streamId);
	const now = new Date();

	return existingMarkets.some((market) => isMarketOpen(market, now));
};

export const generateInsights = async (streamId: string) => {
	if (generatingStreams.has(streamId)) {
		throw new Error("Insights generation already in progress");
	}

	generatingStreams.add(streamId);

	try {
		// Each market costs the server wallet liquidity; never stack them.
		if (await hasOpenMarket(streamId)) {
			throw new TRPCError({
				code: "CONFLICT",
				message:
					"This stream already has an open market. Wait for it to reach its checkpoint before generating new ones.",
			});
		}

		return await executeInsightsGeneration(streamId);
	} finally {
		generatingStreams.delete(streamId);
	}
};

const MIN_CHAT_MESSAGES = 20;

const AUTO_GENERATION_COOLDOWN = 5 * 60 * 1000;

const lastAutoGeneration = new Map<string, number>();

export const autoGenerateInsights = async (streamId: string) => {
	if (generatingStreams.has(streamId)) {
		return null;
	}

	const lastAttempt = lastAutoGeneration.get(streamId);

	if (
		lastAttempt !== undefined &&
		Date.now() - lastAttempt < AUTO_GENERATION_COOLDOWN
	) {
		return null;
	}

	generatingStreams.add(streamId);

	try {
		if (await hasOpenMarket(streamId)) {
			return null;
		}

		const messages = await getRecentChatMessages(streamId, MIN_CHAT_MESSAGES);

		if (messages.length < MIN_CHAT_MESSAGES) {
			return null;
		}

		lastAutoGeneration.set(streamId, Date.now());

		return await executeInsightsGeneration(streamId);
	} finally {
		generatingStreams.delete(streamId);
	}
};
