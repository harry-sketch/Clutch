import { env } from "../../../env";

export const isAutoRoundsEnabled = () =>
	env.PHIX_AUTO_ROUNDS_ENABLED === "true";

// On globalThis so the instrumentation schedulers and route handlers (bundled
// separately by Next) share one view of in-flight work.
export type TRoundsState = {
	inFlight: Set<string>;
	/** Round ids whose checkpoint the rounds scheduler is capturing right now. */
	settlingRounds: Set<string>;
	offlineUntil: Map<string, number>;
	retryAt: Map<string, number>;
	walletWarned: Set<string>;
	wallet: { checkedAt: number; funded: boolean } | null;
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
	tracked: new Set(),
};

globalForRounds.roundsState = roundsState;

/**
 * True while the rounds scheduler is capturing this round's checkpoint (to
 * reuse it as the next round's baseline). The checkpoint scheduler then
 * leaves it alone instead of taking a second capture.
 */
export const isRoundCheckpointBeingCaptured = (roundId: string) =>
	roundsState.settlingRounds.has(roundId);
