import { BASE_URL, type TMarketView } from "@/types";
import { getDisplayStatus } from "../../../utils";

interface Props {
  marketData: TMarketView[];
}

const LABEL = "text-xs font-bold tracking-[0.14em] text-muted uppercase";

const STATUS_TAG: Record<string, string> = {
  active: "bg-live text-white",
  expired: "bg-accent text-page",
  resolved: "bg-white text-page",
};

const MarketCard: React.FC<Props> = ({ marketData }) => {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-live font-display border-l-4 pl-3 text-2xl leading-none font-normal text-white uppercase">
        Prediction Markets
      </h2>

      {marketData.map((market) => {
        const {
          id,
          expiresAt,
          question,
          resolutionCriteria,
          resolutionSource,
        } = market;

        const status = getDisplayStatus(market);
        const isActive = status === "active";

        const closedLabel =
          status === "resolved"
            ? market.outcome
              ? `Resolved · ${market.outcome.toUpperCase()}`
              : "Resolved"
            : "Trading closed · Awaiting resolution";

        const closedTone =
          status === "resolved"
            ? market.outcome === "yes"
              ? "border-yes bg-yes/15 text-yes-ink"
              : market.outcome === "no"
                ? "border-no bg-no/20 text-no-ink"
                : "border-line-strong bg-surface-2 text-soft"
            : "border-accent bg-accent/10 text-accent";

        return (
          <div className="bg-surface flex flex-col" key={id}>
            <div className="flex items-stretch justify-between">
              <span
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.12em] uppercase ${
                  STATUS_TAG[status] ?? "bg-surface-2 text-white"
                }`}
              >
                {isActive && (
                  <span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />
                )}
                {status}
              </span>

              <span className="text-muted flex items-center px-3 text-xs font-bold tracking-[0.12em] uppercase">
                AI generated
              </span>
            </div>

            <h3 className="font-display text-page bg-white px-3 py-2.5 text-xl leading-tight font-normal uppercase">
              {question}
            </h3>

            <div className="flex flex-col gap-3 p-3">
              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className={LABEL}>
                  {isActive ? "Trading closes" : "Trading closed"}
                </span>
                <span className="text-accent font-bold tabular-nums">
                  {new Date(expiresAt).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                    timeZoneName: "short",
                  })}
                </span>
              </p>

              {isActive ? (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    className="bg-yes font-display text-page hover:border-accent flex min-h-12 items-center justify-center border-3 border-transparent text-xl tracking-wide uppercase transition-colors"
                    href={`${BASE_URL}/markets/${market.marketPda}?side=yes`}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Back Yes
                  </a>

                  <a
                    className="bg-no font-display hover:border-accent flex min-h-12 items-center justify-center border-3 border-transparent text-xl tracking-wide text-white uppercase transition-colors"
                    href={`${BASE_URL}/markets/${market.marketPda}?side=no`}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Back No
                  </a>
                </div>
              ) : (
                <p
                  className={`border-l-4 px-3 py-2 text-sm font-bold tracking-[0.08em] uppercase ${closedTone}`}
                >
                  {closedLabel}
                </p>
              )}

              <div className="border-line flex flex-col gap-1 border-t pt-3">
                <span className={LABEL}>Resolution source</span>

                <span className="text-soft text-sm">{resolutionSource}</span>
              </div>

              <div className="border-line flex flex-col gap-1 border-t pt-3">
                <span className={LABEL}>Resolution criteria</span>

                <p className="text-soft text-sm leading-relaxed">
                  {resolutionCriteria}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default MarketCard;
