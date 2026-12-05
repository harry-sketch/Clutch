import { formatMarketQuestion } from "@phix/shared";

interface Props {
  expiresAt: Date;
  question: string;
  status: "active" | "expired" | "resolved";
}

const statusConfig = {
  active: {
    label: "Active Market",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },
  expired: {
    label: "Expired Market",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },
  resolved: {
    label: "Resolved Market",
    className: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  },
};

const MarketHeader: React.FC<Props> = ({ question, expiresAt, status }) => {
  const effectiveStatus =
    status === "active" && expiresAt.getTime() <= Date.now()
      ? "expired"
      : status;

  const config = statusConfig[effectiveStatus];

  const formattedExpiry = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(expiresAt);

  return (
    <div className="mb-4 flex shrink-0 flex-col gap-2">
      <span
        className={`self-start rounded-md border px-3 py-1 text-xs font-medium ${config.className}`}
      >
        {config.label}
      </span>

      <h1 className="max-w-5xl text-xl leading-snug font-semibold sm:text-2xl">
        {formatMarketQuestion(question)}
      </h1>

      <p className="text-xs text-zinc-400 sm:text-sm">
        {effectiveStatus === "resolved"
          ? "Market resolved"
          : `${effectiveStatus === "active" ? "Ends on" : "Expired on"}: ${formattedExpiry} IST`}
      </p>
    </div>
  );
};

export default MarketHeader;
