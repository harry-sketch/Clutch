import {
	createCheckpointMarket,
	JPEG_DATA_URL_PREFIX,
	type TBaselineFrame,
	VISUAL_RESOLUTION_SOURCE,
	withGenerationLock,
} from "../../agents";
import { app } from "../../agents/workflow";
import { getWalletBalance } from "../../solana/balance";
import { pmAmmClient } from "../../solana/client";
import { insertMarketFrames } from "../capture/frame.repository";
import {
	captureLiveFrames,
	type TCapturedFrame,
} from "../capture/frame-capture";
import { getRecentExtensionFrames } from "../capture/recent-extension-frames";
import {
	getConcurrentViewers,
	isViewerCountAvailable,
	type TViewerReading,
} from "../capture/youtube-viewers";
import { upsertStreamInsights } from "../insights/stream-insights.repository";
import {
	buildViewerMarket,
	freeCheckpointSlots,
	isWithinCheckpointWindow,
	MIN_BASELINE_VIEWERS,
	stripObservationTime,
} from "../market/checkpoint";
import { recordObservedViewers } from "../market/checkpoint.repository";
import { getMarketsByStreamId } from "../market/market.repository";
import { ROUNDS_CONFIG } from "./rounds.config";
import {
	isStreamLive,
	isWalletFunded,
	pickRoundVisualDrafts,
	planNextRound,
	remainingAlignedDurationSecs,
	roundTradingEndSecs,
	shouldAttemptVisual,
	type TRoundPlan,
} from "./rounds.logic";
import {
	claimRound,
	extendRoundCheckpoint,
	getLatestRounds,
	getRecentVisualMarkets,
	getRoundCandidates,
	getRoundCheckpointMarkets,
	getRoundHistory,
	releaseRoundClaim,
	type TRoundCandidate,
	updateRound,
} from "./rounds.repository";
import { isAutoRoundsEnabled, roundsState } from "./rounds.state";
import { runRoundsTick } from "./rounds.tick";

type TStartPlan = Exclude<TRoundPlan, { kind: "wait" }>;

const state = roundsState;

const nowSecs = () => Math.floor(Date.now() / 1000);

/** Server wallet balance, re-read at most every `walletCheckIntervalMs` (null when the read failed). */
const readWalletBalance = async () => {
	const now = Date.now();

	if (
		!state.wallet ||
		now - state.wallet.checkedAt >= ROUNDS_CONFIG.walletCheckIntervalMs
	) {
		try {
			const balance = await getWalletBalance(
				pmAmmClient.walletPubkey().toBase58(),
			);

			state.wallet = { checkedAt: now, balance };

			if (!isWalletFunded(balance)) {
				console.warn("[rounds] Server wallet below round minimums", {
					sol: balance.sol,
					mockUSDC: balance.mockUSDC,
					minSol: ROUNDS_CONFIG.minWalletSol,
					minMockUsdc: ROUNDS_CONFIG.minWalletMockUsdc,
				});
			}
		} catch (error) {
			console.error("[rounds] Wallet balance check failed", error);
			state.wallet = { checkedAt: now, balance: null };
		}
	}

	return state.wallet.balance;
};

/**
 * Whether a new round can be paid for right now, for callers that must say
 * why not (the website's "Start markets"). Does not reserve anything.
 */
export const getRoundsWalletStatus = async () => {
	const balance = await readWalletBalance();

	if (!balance) return "unknown" as const;

	return isWalletFunded(balance, state.reservedRounds)
		? ("funded" as const)
		: ("low" as const);
};

const isWalletReady = async (streamId: string) => {
	const balance = await readWalletBalance();

	if (balance && isWalletFunded(balance, state.reservedRounds)) {
		// Reserved until the round finishes (released in runRound).
		state.reservedRounds += 1;
		state.walletWarned.delete(streamId);
		return true;
	}

	if (!state.walletWarned.has(streamId)) {
		state.walletWarned.add(streamId);
		console.warn("[rounds] Skipping rounds: server wallet low", { streamId });
	}

	return false;
};

type TRoundCapture = {
	serverFrames: TCapturedFrame[];
	viewer: TViewerReading | null;
};

/** Records a live viewer reading on the previous round's viewer markets (first write wins). */
const recordPreviousRoundViewers = async (
	previousRoundId: string,
	reading: Extract<TViewerReading, { status: "live" }>,
) => {
	const previousMarkets = await getRoundCheckpointMarkets(previousRoundId);

	for (const market of previousMarkets) {
		if (
			market.marketType === "viewer_count" &&
			market.observeAt &&
			isWithinCheckpointWindow(reading.readAt, market.observeAt)
		) {
			await recordObservedViewers(market.id, reading.viewers, reading.readAt);
		}
	}
};

/**
 * One capture per round start: live frames and the viewer reading, in
 * parallel. For a chained round the viewer reading is recorded as the
 * previous round's checkpoint as soon as it arrives, and each evidence kind
 * is handed back to the checkpoint scheduler the moment its own capture
 * finishes without evidence, so a slow frame capture never holds up a
 * viewer retry (and vice versa).
 */
const captureRoundMoment = async (
	stream: TRoundCandidate,
	previousRoundId: string | null,
): Promise<TRoundCapture> => {
	const readViewers = async () => {
		try {
			const reading =
				stream.platform === "youtube" && isViewerCountAvailable()
					? await getConcurrentViewers(stream.identifier)
					: null;

			if (previousRoundId && reading?.status === "live") {
				try {
					await recordPreviousRoundViewers(previousRoundId, reading);
				} catch (error) {
					console.error("[rounds] Failed to record checkpoint viewers", {
						previousRoundId,
						error,
					});
				}
			}

			return reading;
		} finally {
			// Recorded or failed: either way the checkpoint scheduler may retry now.
			if (previousRoundId) state.settling.viewer.delete(previousRoundId);
		}
	};

	const [frames, viewer] = await Promise.all([
		captureLiveFrames({
			platform: stream.platform,
			identifier: stream.identifier,
			count: ROUNDS_CONFIG.baselineFrameCount,
		}).then((result) => {
			if (!result.ok && previousRoundId) {
				state.settling.frames.delete(previousRoundId);
			}

			return result;
		}),
		readViewers(),
	]);

	return { serverFrames: frames.ok ? frames.frames : [], viewer };
};

/**
 * Settles the previous round with this round's capture: stores the frames as
 * its checkpoint evidence (the viewer reading was recorded as soon as it
 * arrived). Returns the viewer count actually recorded at that checkpoint
 * (first write wins), so the new round's baseline is exactly the previous
 * round's observed value.
 */
const settlePreviousRound = async (
	previousRoundId: string,
	capture: TRoundCapture,
) => {
	const previousMarkets = await getRoundCheckpointMarkets(previousRoundId);

	const frameRows = previousMarkets.flatMap((market) => {
		const { observeAt } = market;

		if (market.marketType !== "visual_checkpoint" || !observeAt) return [];

		return capture.serverFrames
			.filter((frame) => isWithinCheckpointWindow(frame.capturedAt, observeAt))
			.map((frame) => ({
				marketId: market.id,
				kind: "checkpoint" as const,
				source: "server" as const,
				capturedAt: frame.capturedAt,
				mimeType: frame.mimeType,
				imageBase64: frame.jpeg.toString("base64"),
			}));
	});

	await insertMarketFrames(frameRows);

	const viewerMarkets = previousMarkets.filter(
		(market) => market.marketType === "viewer_count" && market.observeAt,
	);

	const settledViewers =
		viewerMarkets.length > 0
			? (await getRoundCheckpointMarkets(previousRoundId)).find(
					(market) =>
						market.marketType === "viewer_count" &&
						market.observedViewers !== null &&
						market.observedViewersAt !== null,
				)
			: undefined;

	return {
		framesStored: frameRows.length,
		visualMarkets: previousMarkets.filter(
			(market) => market.marketType === "visual_checkpoint",
		).length,
		viewerReading:
			settledViewers?.observedViewers != null &&
			settledViewers.observedViewersAt
				? {
						viewers: settledViewers.observedViewers,
						readAt: settledViewers.observedViewersAt,
					}
				: null,
	};
};

const toBaselineFrames = (
	stream: TRoundCandidate,
	capture: TRoundCapture,
): TBaselineFrame[] => {
	if (capture.serverFrames.length > 0) {
		return capture.serverFrames.map((frame) => ({
			dataUrl: `${JPEG_DATA_URL_PREFIX}${frame.jpeg.toString("base64")}`,
			capturedAt: frame.capturedAt,
			source: "server",
		}));
	}

	// Server capture can be blocked (datacenter IPs); fresh extension frames
	// are the same fallback the manual path uses.
	return getRecentExtensionFrames(stream.streamId).map((frame) => ({
		...frame,
		source: "extension",
	}));
};

/**
 * Visual market drafts from title/channel + frames (chat is optional here),
 * at most `maxVisualMarketsPerRound`, none repeating a recent visual question.
 */
const generateVisualDrafts = async (
	streamId: string,
	baselineFrames: TBaselineFrame[],
) => {
	const recentVisualMarkets = await getRecentVisualMarkets(
		streamId,
		ROUNDS_CONFIG.recentVisualHistory,
	);

	const result = await app.invoke({
		streamId,
		allowEmptyChat: true,
		existingMarkets: recentVisualMarkets.map((market) => ({
			...market,
			question: stripObservationTime(market.question),
			expiresAt: market.expiresAt.toISOString(),
		})),
		baselineFrames: baselineFrames.map((frame) => ({
			dataUrl: frame.dataUrl,
			capturedAt: frame.capturedAt.toISOString(),
		})),
	});

	// Only replace stored insights with an analysis that actually saw chat.
	if (result.messages?.length) {
		await upsertStreamInsights({ streamId, analysis: result.analysis });
	}

	const drafts = result.checkpointMarkets ?? [];

	return {
		draftCount: drafts.length,
		drafts: pickRoundVisualDrafts(
			drafts,
			recentVisualMarkets.map((market) => market.question),
		),
	};
};

/** Round note when no frame could be captured (server capture blocked, no extension frames). */
export const VISUAL_CAPTURE_UNAVAILABLE_NOTE = "visual capture unavailable";

/** Creates a round whose spend `isWalletReady` already reserved, then releases it. */
const runReservedRound = async (stream: TRoundCandidate, plan: TStartPlan) => {
	try {
		await createRound(stream, plan);
	} finally {
		state.reservedRounds = Math.max(0, state.reservedRounds - 1);
	}
};

const runRound = async (stream: TRoundCandidate, plan: TStartPlan) => {
	if (!(await isWalletReady(stream.streamId))) return;

	await runReservedRound(stream, plan);
};

const createRound = async (stream: TRoundCandidate, plan: TStartPlan) => {
	const previousRoundId = plan.kind === "chained" ? plan.previousRoundId : null;

	const claim = await claimRound({
		streamId: stream.streamId,
		roundNumber: plan.roundNumber,
		startsAt: plan.startsAt,
		chainedFromRoundId: previousRoundId,
	});

	// Another tick or instance owns this round.
	if (!claim) return;

	if (previousRoundId) {
		state.settling.viewer.add(previousRoundId);
		state.settling.frames.add(previousRoundId);
	}

	const counts = { visual: 0, viewer: 0 };
	let visualAttempted = false;
	let note: string | null = null;
	let released = false;

	state.creationPhase.set(stream.streamId, "reading");

	try {
		const capture = await captureRoundMoment(stream, previousRoundId);
		const baselineFrames = toBaselineFrames(stream, capture);

		// Extension frames may still serve as baseline material, never as
		// proof that the stream is live.
		const live = isStreamLive({
			viewerStatus: capture.viewer?.status ?? "skipped",
			serverFramesCaptured: capture.serverFrames.length > 0,
		});

		if (!live) {
			await releaseRoundClaim(claim.id);
			released = true;

			const retryMs =
				plan.kind === "chained"
					? ROUNDS_CONFIG.chainedRetryMs
					: ROUNDS_CONFIG.offlineRetryMs;

			if (plan.kind === "chained") {
				state.retryAt.set(stream.streamId, Date.now() + retryMs);
			} else {
				state.offlineUntil.set(stream.streamId, Date.now() + retryMs);
			}

			console.info("[rounds] Stream not live; no round", {
				streamId: stream.streamId,
				roundNumber: plan.roundNumber,
				viewer: capture.viewer,
				retryInMs: retryMs,
			});

			return;
		}

		state.offlineUntil.delete(stream.streamId);

		let viewerBaseline =
			capture.viewer?.status === "live"
				? { viewers: capture.viewer.viewers, readAt: capture.viewer.readAt }
				: null;

		if (previousRoundId) {
			const settled = await settlePreviousRound(previousRoundId, capture);

			// The previous round's recorded checkpoint value is this round's baseline.
			viewerBaseline = settled.viewerReading ?? viewerBaseline;

			console.info("[rounds] Previous round settled by shared capture", {
				streamId: stream.streamId,
				previousRoundId,
				framesStored: settled.framesStored,
				visualMarkets: settled.visualMarkets,
				viewerReading: settled.viewerReading,
			});
		}

		if (previousRoundId) state.settling.frames.delete(previousRoundId);

		const baselineAt =
			capture.serverFrames[0]?.capturedAt ??
			viewerBaseline?.readAt ??
			baselineFrames[0]?.capturedAt ??
			new Date();

		await updateRound(claim.id, {
			baselineAt,
			baselineViewers: viewerBaseline?.viewers ?? null,
		});

		const history = await getRoundHistory(
			stream.streamId,
			ROUNDS_CONFIG.backoffHistoryLimit,
		);

		let drafts: Awaited<ReturnType<typeof generateVisualDrafts>>["drafts"] = [];
		let draftCount = 0;

		if (baselineFrames.length > 0 && shouldAttemptVisual(history, new Date())) {
			state.creationPhase.set(stream.streamId, "writing");

			try {
				({ drafts, draftCount } = await generateVisualDrafts(
					stream.streamId,
					baselineFrames,
				));
				visualAttempted = true;
			} catch (error) {
				console.error("[rounds] Visual generation failed", {
					streamId: stream.streamId,
					error,
				});
				note = "visual generation failed";
			}
		} else if (baselineFrames.length > 0) {
			note = "visual generation backed off";
		} else {
			note = VISUAL_CAPTURE_UNAVAILABLE_NOTE;
		}

		const notes = note ? [note] : [];

		// Under the generation lock shared with manual generation: the
		// one-open-market-per-type rule holds across manual and automatic
		// markets, checked and acted on without a concurrent creation.
		const createMarkets = async () => {
			// The previous round's markets reached their checkpoint (this round
			// starts at it), so only manual or other open markets take a slot.
			const slots = freeCheckpointSlots(
				await getMarketsByStreamId(stream.streamId),
				new Date(),
			);

			if (!slots.viewer) notes.push("viewer slot taken by an open market");
			if (!slots.visual) notes.push("visual slot taken by an open market");

			// Every market of the round ends at the same on-chain second, so the
			// next round's single capture settles all of them.
			const targetEndSecs = roundTradingEndSecs(nowSecs());

			const create = async (
				args: Omit<
					Parameters<typeof createCheckpointMarket>[0],
					"streamId" | "durationSecs" | "roundId"
				>,
			) => {
				const durationSecs = remainingAlignedDurationSecs(
					targetEndSecs,
					nowSecs(),
				);

				// Too late to end with the others: it would need its own capture.
				if (durationSecs === null) {
					console.warn("[rounds] Skipping market: past the alignment budget", {
						streamId: stream.streamId,
						roundId: claim.id,
						question: args.market.question,
					});
					notes.push("market skipped: creation past the alignment budget");
					return null;
				}

				const created = await createCheckpointMarket({
					...args,
					streamId: stream.streamId,
					durationSecs,
					roundId: claim.id,
				});

				if (created) {
					await extendRoundCheckpoint(claim.id, new Date(created.observeAt));
				}

				return created;
			};

			if (
				slots.viewer &&
				viewerBaseline &&
				viewerBaseline.viewers >= MIN_BASELINE_VIEWERS
			) {
				const viewerMarket = buildViewerMarket(
					viewerBaseline.viewers,
					ROUNDS_CONFIG.viewerGrowthThresholdBps,
				);

				try {
					const created = await create({
						market: viewerMarket,
						marketType: "viewer_count",
						baselineViewers: viewerBaseline.viewers,
						targetViewers: viewerMarket.targetViewers,
					});

					if (created) counts.viewer += 1;
				} catch (error) {
					console.error("[rounds] Viewer market creation failed", {
						streamId: stream.streamId,
						error,
					});
				}
			}

			for (const draft of slots.visual ? drafts : []) {
				if (counts.visual >= ROUNDS_CONFIG.maxVisualMarketsPerRound) break;

				try {
					const created = await create({
						market: {
							question: draft.question,
							onChainName: draft.onChainName,
							resolutionCriteria: draft.resolutionCriteria,
							resolutionSource: VISUAL_RESOLUTION_SOURCE,
						},
						marketType: "visual_checkpoint",
						baselineFrames,
					});

					if (created) counts.visual += 1;
				} catch (error) {
					console.error("[rounds] Visual market creation failed", {
						streamId: stream.streamId,
						question: draft.question,
						error,
					});
				}
			}

			return true;
		};

		state.creationPhase.set(stream.streamId, "opening");

		if (!(await withGenerationLock(stream.streamId, createMarkets))) {
			notes.push("manual generation in progress");
		}

		note = notes.length > 0 ? notes.join("; ") : null;

		console.info("[rounds] Round started", {
			streamId: stream.streamId,
			roundNumber: plan.roundNumber,
			kind: plan.kind,
			startsAt: plan.startsAt.toISOString(),
			baselineAt: baselineAt.toISOString(),
			baselineViewers: viewerBaseline?.viewers ?? null,
			visualAttempted,
			visualDrafts: draftCount,
			visualDraftsKept: drafts.length,
			visualMarkets: counts.visual,
			viewerMarkets: counts.viewer,
		});
	} finally {
		state.creationPhase.delete(stream.streamId);

		if (previousRoundId) {
			state.settling.viewer.delete(previousRoundId);
			state.settling.frames.delete(previousRoundId);
		}

		// Spending changes the balance; re-read it before the next round.
		if (counts.visual + counts.viewer > 0) state.wallet = null;

		if (!released) {
			await updateRound(claim.id, {
				status: counts.visual + counts.viewer > 0 ? "open" : "empty",
				visualAttempted,
				visualMarketCount: counts.visual,
				viewerMarketCount: counts.viewer,
				note,
			}).catch((error: unknown) =>
				console.error("[rounds] Failed to finalize round", {
					roundId: claim.id,
					error,
				}),
			);
		}
	}
};

/**
 * Starts the stream's next round now, outside the scheduler tick (the
 * website's "Start markets"): same plan, wallet guard and creation as a tick,
 * in the background. Returns "wait" while the latest round's checkpoint has
 * not passed, "in_flight" while a round is already being started, and
 * "wallet_low" when the wallet cannot pay for it. The round's spend is
 * reserved before "started" is returned, so concurrent starts can never be
 * acknowledged for more rounds than the wallet covers.
 *
 * Works whether or not PHIX_AUTO_ROUNDS_ENABLED is on: when it is off nothing
 * chains, so this creates a single round.
 */
export const startRoundNow = async (stream: TRoundCandidate) => {
	if (state.inFlight.has(stream.streamId))
		return { kind: "in_flight" } as const;

	// Taken before any await so a concurrent tick skips this stream.
	state.inFlight.add(stream.streamId);

	let handedOff = false;

	try {
		const latest =
			(await getLatestRounds([stream.streamId])).get(stream.streamId) ?? null;

		const plan = planNextRound(latest, new Date());

		if (plan.kind === "wait") {
			return { kind: "wait", until: plan.until } as const;
		}

		if (!(await isWalletReady(stream.streamId))) {
			return { kind: "wallet_low" } as const;
		}

		handedOff = true;

		void runReservedRound(stream, plan)
			.catch((error: unknown) =>
				console.error("[rounds] Round failed", {
					streamId: stream.streamId,
					roundNumber: plan.roundNumber,
					error,
				}),
			)
			.finally(() => state.inFlight.delete(stream.streamId));

		return { kind: "started", roundNumber: plan.roundNumber } as const;
	} finally {
		if (!handedOff) state.inFlight.delete(stream.streamId);
	}
};

const logTrackingChanges = (tracked: TRoundCandidate[]) => {
	const next = new Set(tracked.map((stream) => stream.streamId));

	for (const stream of tracked) {
		if (!state.tracked.has(stream.streamId)) {
			console.info("[rounds] Tracking stream", {
				streamId: stream.streamId,
				platform: stream.platform,
				identifier: stream.identifier,
				lastInterestAt: stream.lastInterestAt.toISOString(),
			});
		}
	}

	for (const streamId of state.tracked) {
		if (!next.has(streamId)) {
			console.info("[rounds] Stopped tracking stream (no new rounds)", {
				streamId,
			});
		}
	}

	state.tracked = next;
};

/**
 * One rounds tick. Due work is derived from the database (interest signals
 * and each stream's latest round), so restarts never lose or duplicate rounds.
 */
export const processRounds = async (now = new Date()) => {
	const offline = new Set(
		[...state.offlineUntil]
			.filter(([, until]) => until > now.getTime())
			.map(([streamId]) => streamId),
	);

	const result = await runRoundsTick<TRoundCandidate>(
		{
			enabled: isAutoRoundsEnabled(),
			getCandidates: getRoundCandidates,
			getLatestRounds,
			offlineStreamIds: offline,
			inFlightStreamIds: state.inFlight,
			isRetryBlocked: (streamId, at) =>
				(state.retryAt.get(streamId) ?? 0) > at.getTime(),
			startRound: (stream, plan) => {
				state.inFlight.add(stream.streamId);

				void runRound(stream, plan)
					.catch((error: unknown) =>
						console.error("[rounds] Round failed", {
							streamId: stream.streamId,
							roundNumber: plan.roundNumber,
							error,
						}),
					)
					.finally(() => state.inFlight.delete(stream.streamId));
			},
		},
		now,
	);

	if (isAutoRoundsEnabled()) logTrackingChanges(result.tracked);

	return result;
};
