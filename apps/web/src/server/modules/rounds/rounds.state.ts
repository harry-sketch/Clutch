import { env } from "../../../env";
import { isAutoRoundsFlagOn } from "./rounds.config";
import type { TCheckpointEvidenceKind } from "./rounds.logic";

/** On unless PHIX_AUTO_ROUNDS_ENABLED is "false" (see isAutoRoundsFlagOn). */
export const isAutoRoundsEnabled = () =>
	isAutoRoundsFlagOn(env.PHIX_AUTO_ROUNDS_ENABLED);

// On globalThis so the instrumentation schedulers and route handlers (bundled
// separately by Next) share one view of in-flight work.
export type TRoundsState = {
	inFlight: Set<string>;
	/**
	 * Round ids whose checkpoint the rounds scheduler is capturing right now,
	 * per evidence kind (a finished viewer read releases its kind at once).
	 */
	settling: Record<TCheckpointEvidenceKind, Set<string>>;
	offlineUntil: Map<string, number>;
	retryAt: Map<string, number>;
	walletWarned: Set<string>;
	/** Last balance read (null when the read failed). */
	wallet: {
		checkedAt: number;
		balance: { sol: number; mockUSDC: number } | null;
	} | null;
	/** Rounds that passed the wallet check and may still be spending. */
	reservedRounds: number;
	tracked: Set<string>;
	/** What a round being created is doing right now, per stream (for the website). */
	creationPhase: Map<string, TRoundCreationPhase>;
};

/** Steps of round creation, in order. */
export type TRoundCreationPhase = "reading" | "writing" | "opening";

const globalForRounds = globalThis as typeof globalThis & {
	roundsState?: TRoundsState;
};

export const roundsState: TRoundsState = globalForRounds.roundsState ?? {
	inFlight: new Set(),
	settling: { viewer: new Set(), frames: new Set() },
	offlineUntil: new Map(),
	retryAt: new Map(),
	walletWarned: new Set(),
	wallet: null,
	reservedRounds: 0,
	tracked: new Set(),
	creationPhase: new Map(),
};

// A state object from before a hot reload may predate newer fields.
roundsState.reservedRounds ??= 0;
roundsState.settling ??= { viewer: new Set(), frames: new Set() };
roundsState.creationPhase ??= new Map();

globalForRounds.roundsState = roundsState;

/**
 * True while the rounds scheduler is capturing this kind of checkpoint
 * evidence for the round (to reuse it as the next round's baseline). The
 * checkpoint scheduler then leaves those markets alone instead of taking a
 * second capture.
 */
export const isRoundCheckpointBeingCaptured = (
	roundId: string,
	kind: TCheckpointEvidenceKind,
) => roundsState.settling[kind].has(roundId);
