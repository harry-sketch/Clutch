const UTC_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const pad2 = (value: number) => String(value).padStart(2, "0");

/**
 * "16:39:35 UTC": 24-hour UTC clock time. Built from the UTC fields, so the
 * result never depends on the browser or server timezone or locale.
 */
export const formatUtcTime = (
  value: Date | string | number,
  { seconds = true }: { seconds?: boolean } = {},
): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  const time = `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}`;

  return `${seconds ? `${time}:${pad2(date.getUTCSeconds())}` : time} UTC`;
};

/** "Dec 8, 2026, 16:39:35 UTC": the one timestamp format for market UI. */
export const formatUtcDateTime = (
  value: Date | string | number,
  options: { seconds?: boolean } = {},
): string => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return `${UTC_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}, ${formatUtcTime(date, options)}`;
};

export const formatMarketQuestion = (question: string): string => {
  return question.replace(
    /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g,
    (timestamp) => {
      const date = new Date(timestamp);

      if (Number.isNaN(date.getTime())) return timestamp;

      return formatUtcDateTime(date);
    },
  );
};

export const formatAmount = (amount: number | null) => {
  if (amount === null || !Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
};
