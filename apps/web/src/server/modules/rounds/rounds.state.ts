import { env } from "../../../env";
import { isAutoRoundsFlagOn } from "./rounds.config";

/** On unless PHIX_AUTO_ROUNDS_ENABLED is "false" (see isAutoRoundsFlagOn). */
export const isAutoRoundsEnabled = () =>
	isAutoRoundsFlagOn(env.PHIX_AUTO_ROUNDS_ENABLED);

// On globalThis so the instrumentation schedulers and route handlers (bundled
// separately by Next) share one view of in-flight work.
export type TRoundsState = {
	inFlight: Set<string>;
	/** Round ids whose checkpoint the rounds scheduler is capturing right now. */
	settlingRounds: Set<string>;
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
};

const globalForRounds = globalThis as typeof globalThis & {
	roundsState?: TRoundsState;
};

export const roundsState: TRoundsState = globalForRounds.roundsState ?? {
	inFlight: new Set(),
	settlingRounds: new Set(),
	offlineUntil: new Map(),
	retryAt: new Map(),
	walletWarned: new Set(),
	wallet: null,
	reservedRounds: 0,
	tracked: new Set(),
};

// A state object from before a hot reload may predate newer fields.
roundsState.reservedRounds ??= 0;

globalForRounds.roundsState = roundsState;

/**
 * True while the rounds scheduler is capturing this round's checkpoint (to
 * reuse it as the next round's baseline). The checkpoint scheduler then
 * leaves it alone instead of taking a second capture.
 */
export const isRoundCheckpointBeingCaptured = (roundId: string) =>
	roundsState.settlingRounds.has(roundId);
