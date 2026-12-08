import { BASE_URL, type TMarketView } from "@/types";
import { getDisplayStatus } from "../../../utils";

interface Props {
  marketData: TMarketView[];
}

const MarketCard: React.FC<Props> = ({ marketData }) => {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-zinc-800 p-4">
      <h2 className="font-semibold">Prediction Markets</h2>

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

        return (
          <div
            className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
            key={id}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-emerald-400">
                ✨ AI Generated
              </span>

              <span className="rounded-md bg-zinc-800 px-2 py-1 text-[10px] text-zinc-300 capitalize">
                {status}
              </span>
            </div>

            <h3 className="text-sm font-medium">{question}</h3>

            <p className="text-xs text-zinc-200">
              {isActive ? "Expires" : "Expired"}:{" "}
              {new Date(expiresAt).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
                timeZoneName: "short",
              })}
            </p>

            {isActive ? (
              <div className="grid grid-cols-2 gap-2">
                <a
                  className="cursor-pointer rounded-lg bg-green-500/10 py-2 text-center text-sm font-medium text-green-400 hover:bg-green-500/20"
                  href={`${BASE_URL}/markets/${market.marketPda}?side=yes`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  YES
                </a>

                <a
                  className="cursor-pointer rounded-lg bg-red-500/10 py-2 text-center text-sm font-medium text-red-400 hover:bg-red-500/20"
                  href={`${BASE_URL}/markets/${market.marketPda}?side=no`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  NO
                </a>
              </div>
            ) : (
              <p className="rounded-lg bg-zinc-800 py-2 text-center text-sm font-medium text-zinc-400">
                {closedLabel}
              </p>
            )}

            <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
              <span className="text-[10px] text-zinc-500">
                Resolution source
              </span>

              <span className="text-xs text-zinc-300">{resolutionSource}</span>
            </div>

            <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
              <span className="text-[10px] text-zinc-500">
                Resolution Criteria
              </span>

              <p className="text-xs leading-relaxed text-zinc-300">
                {resolutionCriteria}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default MarketCard;
