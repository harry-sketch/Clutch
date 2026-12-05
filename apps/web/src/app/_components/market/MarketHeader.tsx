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

  const formattedExpiry = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(expiresAt);

  return (
    <div className="mb-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span
          className={`rounded-lg border px-3 py-1 text-xs ${config.className}`}
        >
          {config.label}
        </span>

        <span className="text-xs text-zinc-500">AI-generated prediction</span>

        <span className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400">
          Solana Devnet
        </span>
      </div>

      <h1 className="max-w-4xl text-2xl font-semibold sm:text-3xl">
        {question}
      </h1>

      <p className="mt-3 text-sm text-zinc-400">
        {effectiveStatus === "resolved"
          ? "Market resolved"
          : `${effectiveStatus === "active" ? "Ends on" : "Expired on"}: ${formattedExpiry} UTC`}
      </p>
    </div>
  );
};

export default MarketHeader;
