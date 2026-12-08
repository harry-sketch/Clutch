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
	buildCheckpointMarketText,
	CHECKPOINT_TRADING_DURATION_SECS,
	computeObserveAt,
	freeCheckpointSlots,
	planCheckpointMarkets,
	stripObservationTime,
} from "../modules/market/checkpoint";
import {
	getMarketsByStreamId,
	insertMarket,
} from "../modules/market/market.repository";
import { isAutoRoundsEnabled } from "../modules/rounds/rounds.state";
import { findStreamKeyById } from "../modules/stream/stream.repository";
import { createMarket, getMarket, prepareMarketParams } from "../solana/market";
import type { TMarket } from "./schemas";
import { app } from "./workflow";

export type TCreatedMarket = TMarket["markets"][number] &
	Awaited<ReturnType<typeof createMarket>> & {
		marketType: "visual_checkpoint" | "viewer_count";
		observeAt: string;
	};

export type TBaselineFrame = {
	dataUrl: string;
	capturedAt: Date;
	source: "server" | "extension";
};

/** Recent visual questions the generator must not repeat. */
const RECENT_VISUAL_HISTORY = 6;
const BASELINE_FRAME_COUNT = 2;
export const VISUAL_RESOLUTION_SOURCE =
	"Livestream screenshot captured inside the evidence window that starts at the scheduled observation time";

// On globalThis: the insights scheduler (instrumentation) and the tRPC route
// handlers are bundled separately by Next, and a module-level lock would let a
// manual and an automatic generation run at once and stack duplicate markets.
const globalForGeneration = globalThis as typeof globalThis & {
	generatingStreams?: Set<string>;
	lastAutoGeneration?: Map<string, number>;
};

const generatingStreams: Set<string> =
	globalForGeneration.generatingStreams ?? new Set();

globalForGeneration.generatingStreams = generatingStreams;

export const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";

/**
 * Runs `fn` while holding the stream's generation lock (the one manual and
 * chat-triggered generation take), so automatic rounds and manual
 * generation never create markets for one stream at the same time. Null,
 * without running `fn`, when the lock is already held.
 */
export const withGenerationLock = async <T>(
	streamId: string,
	fn: () => Promise<T>,
): Promise<T | null> => {
	if (generatingStreams.has(streamId)) return null;

	generatingStreams.add(streamId);

	try {
		return await fn();
	} finally {
		generatingStreams.delete(streamId);
	}
};

/** Current screen for the market agent: server capture, else recent extension frames. */
const captureBaselineFrames = async (
	stream: NonNullable<Awaited<ReturnType<typeof findStreamKeyById>>>,
): Promise<TBaselineFrame[]> => {
	// Read before the server attempt: a blocked yt-dlp can take long enough to
	// fail that frames that are fresh now would have aged out afterwards.
	const extensionFrames = getRecentExtensionFrames(stream.id);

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

	return extensionFrames.map((frame) => ({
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

export const createCheckpointMarket = async ({
	streamId,
	market,
	marketType,
	baselineFrames = [],
	baselineViewers = null,
	targetViewers = null,
	durationSecs = CHECKPOINT_TRADING_DURATION_SECS,
	roundId = null,
}: {
	streamId: string;
	market: Omit<TMarket["markets"][number], "expiresAt">;
	marketType: "visual_checkpoint" | "viewer_count";
	/** Every frame the generator saw, kept so reviewers can audit the question. */
	baselineFrames?: TBaselineFrame[];
	baselineViewers?: number | null;
	targetViewers?: number | null;
	/** On-chain trading duration; rounds stretch it so a round's markets end together. */
	durationSecs?: number;
	/** Automatic round that owns the market (PHIX_AUTO_ROUNDS_ENABLED). */
	roundId?: string | null;
}): Promise<TCreatedMarket | null> => {
	const params = prepareMarketParams(market, durationSecs);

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

	// The same observeAt is persisted, drives capture and is written into the text.
	const text = buildCheckpointMarketText(
		{
			marketType,
			question: market.question,
			resolutionCriteria: market.resolutionCriteria,
		},
		observeAt,
	);

	const insertedMarket = await insertMarket({
		streamId,
		question: text.question,
		onChainName: market.onChainName,
		expiresAt,
		resolutionCriteria: text.resolutionCriteria,
		resolutionSource: market.resolutionSource,
		marketId: String(onChainMarket.marketId),
		marketPda: onChainMarket.marketPda,
		signature: onChainMarket.signature,
		marketType,
		observeAt,
		baselineViewers,
		targetViewers,
		roundId,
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
		...text,
		...onChainMarket,
		expiresAt: expiresAt.toISOString(),
		marketType,
		observeAt: observeAt.toISOString(),
	};
};

type TSlots = ReturnType<typeof freeCheckpointSlots>;

const executeInsightsGeneration = async (streamId: string, slots: TSlots) => {
	const stream = await findStreamKeyById(streamId);

	if (!stream) {
		throw new Error("Stream not found");
	}

	// No frames (so no visual drafts) while a visual market is still open.
	const [existingMarkets, baselineFrames] = await Promise.all([
		getMarketsByStreamId(streamId),
		slots.visual ? captureBaselineFrames(stream) : [],
	]);

	// Newest first. Shown to the generator and used to drop repeated drafts.
	const recentVisualMarkets = existingMarkets
		.filter((market) => market.marketType === "visual_checkpoint")
		.slice(0, RECENT_VISUAL_HISTORY);

	const result = await app.invoke({
		streamId,
		existingMarkets: recentVisualMarkets.map((market) => ({
			onChainName: market.onChainName,
			question: stripObservationTime(market.question),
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

	const viewerReading =
		slots.viewer && stream.platform === "youtube" && isViewerCountAvailable()
			? await getConcurrentViewers(stream.identifier)
			: null;

	// At most one visual and one viewer market per cycle.
	const plan = planCheckpointMarkets({
		drafts: result.checkpointMarkets ?? [],
		hasBaselineFrames: baselineFrames.length > 0,
		recentVisualQuestions: recentVisualMarkets.map((market) => market.question),
		viewers: viewerReading?.status === "live" ? viewerReading.viewers : null,
		slots,
	});

	console.info("[markets] Generation plan", {
		streamId,
		slots,
		baselineFrames: baselineFrames.length,
		baselineSource: baselineFrames[0]?.source ?? null,
		visualDrafts: result.checkpointMarkets?.length ?? 0,
		visual: plan.visual
			? {
					question: plan.visual.question,
					visibleElement: plan.visual.visibleElement,
					currentState: plan.visual.currentState,
				}
			: null,
		viewerReading,
		viewer: plan.viewer?.question ?? null,
	});

	const createdMarkets: TCreatedMarket[] = [];

	if (plan.visual) {
		const draft = plan.visual;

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

	if (plan.viewer && viewerReading?.status === "live") {
		const viewerMarket = plan.viewer;

		try {
			const created = await createCheckpointMarket({
				streamId: result.streamId,
				market: viewerMarket,
				marketType: "viewer_count",
				baselineViewers: viewerReading.viewers,
				targetViewers: viewerMarket.targetViewers,
			});

			if (created) createdMarkets.push(created);
		} catch (error) {
			console.error("Market creation failed:", viewerMarket.question, error);
		}
	}

	return {
		analysis: result.analysis,
		markets: createdMarkets,
	};
};

/** Null when the stream already has an open market of every type. */
const getFreeSlots = async (streamId: string) => {
	const slots = freeCheckpointSlots(
		await getMarketsByStreamId(streamId),
		new Date(),
	);

	return slots.visual || slots.viewer ? slots : null;
};

export const generateInsights = async (streamId: string) => {
	if (generatingStreams.has(streamId)) {
		throw new Error("Insights generation already in progress");
	}

	generatingStreams.add(streamId);

	try {
		// Each market costs the server wallet liquidity; never stack a type.
		const slots = await getFreeSlots(streamId);

		if (!slots) {
			throw new TRPCError({
				code: "CONFLICT",
				message:
					"This stream already has its open markets. Wait for them to reach their checkpoint before generating new ones.",
			});
		}

		return await executeInsightsGeneration(streamId, slots);
	} finally {
		generatingStreams.delete(streamId);
	}
};

const MIN_CHAT_MESSAGES = 20;

const AUTO_GENERATION_COOLDOWN = 5 * 60 * 1000;

const lastAutoGeneration: Map<string, number> =
	globalForGeneration.lastAutoGeneration ?? new Map();

globalForGeneration.lastAutoGeneration = lastAutoGeneration;

/**
 * Chat analysis only, no markets: what chat-triggered generation does while
 * automatic rounds own market creation. Keeps stream insights fresh on the
 * same cadence as before, whether or not frames exist or visual generation
 * is backed off. Does not take the generation lock (it creates nothing).
 */
const refreshChatInsights = async (streamId: string) => {
	const result = await app.invoke({
		streamId,
		existingMarkets: [],
		baselineFrames: [],
	});

	await upsertStreamInsights({ streamId, analysis: result.analysis });

	return { analysis: result.analysis, markets: [] as TCreatedMarket[] };
};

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

	// Automatic rounds own automatic market creation (no double creation);
	// chat-triggered generation keeps refreshing insights only.
	if (isAutoRoundsEnabled()) {
		const messages = await getRecentChatMessages(streamId, MIN_CHAT_MESSAGES);

		if (messages.length < MIN_CHAT_MESSAGES) {
			return null;
		}

		lastAutoGeneration.set(streamId, Date.now());

		return await refreshChatInsights(streamId);
	}

	generatingStreams.add(streamId);

	try {
		const slots = await getFreeSlots(streamId);

		if (!slots) {
			return null;
		}

		const messages = await getRecentChatMessages(streamId, MIN_CHAT_MESSAGES);

		if (messages.length < MIN_CHAT_MESSAGES) {
			return null;
		}

		lastAutoGeneration.set(streamId, Date.now());

		return await executeInsightsGeneration(streamId, slots);
	} finally {
		generatingStreams.delete(streamId);
	}
};
