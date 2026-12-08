/**
 * Daily YouTube Data API budget for non-critical reads (home page discovery
 * and stream page lookups). The project quota is 10,000 units a day and
 * checkpoint viewer readings resolve markets, so they are never budgeted:
 * everything above this budget stays available to them.
 *
 * Pure module (no env, database or network imports).
 */

/** Units a day discovery and stream page lookups may spend between them. */
export const YOUTUBE_NON_CRITICAL_DAILY_UNITS = 3_000;

// The API quota resets at midnight Pacific time.
const quotaDayFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: "America/Los_Angeles",
});

export type TQuotaBudget = { day: string; used: number };

/**
 * Spends `units` from the day's budget and returns true, or returns false
 * (spending nothing) when that would exceed `limit`. Units are counted when
 * a request is made, whether or not it succeeds, so failures and retries
 * can never spend more than the budget.
 */
export const trySpendQuota = (
	budget: TQuotaBudget,
	units: number,
	now: Date,
	limit: number = YOUTUBE_NON_CRITICAL_DAILY_UNITS,
) => {
	const day = quotaDayFormatter.format(now);

	if (budget.day !== day) {
		budget.day = day;
		budget.used = 0;
	}

	if (budget.used + units > limit) return false;

	budget.used += units;

	return true;
};
