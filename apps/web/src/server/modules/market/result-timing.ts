import { checkpointResolutionEligibleAt, type TMarketType } from "./checkpoint";
import { RESOLUTION_GRACE_PERIOD_MS } from "./market.repository";
import { RESOLUTION_INTERVAL_MS } from "./resolution.scheduler";

/**
 * Best estimate of when a market's resolution recommendation will exist,
 * built from the same constants the resolution scheduler uses: the market
 * becomes eligible, then the next scheduler tick (at most one interval
 * later) picks it up.
 *
 * - Checkpoint markets: observeAt + CHECKPOINT_RESOLUTION_GRACE_MS + tick
 *   (about 2.5 min after the checkpoint).
 * - Legacy markets: expiresAt + RESOLUTION_GRACE_PERIOD_MS + tick
 *   (about 2 min after trading closes).
 *
 * Display-only: nothing schedules work from this value.
 */
export const estimateResultDueAt = ({
	marketType,
	expiresAt,
	observeAt,
}: {
	marketType: TMarketType;
	expiresAt: Date;
	observeAt: Date | null;
}) => {
	const eligibleAt =
		marketType !== "legacy" && observeAt
			? checkpointResolutionEligibleAt(observeAt).getTime()
			: expiresAt.getTime() + RESOLUTION_GRACE_PERIOD_MS;

	return new Date(eligibleAt + RESOLUTION_INTERVAL_MS);
};
