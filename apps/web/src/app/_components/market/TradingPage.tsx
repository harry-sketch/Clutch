import { notFound } from "next/navigation";
import { getMarketByPda } from "../../../server/modules/market/market.repository";
import { MarketChart } from "./MarketChart";
import MarketHeader from "./MarketHeader";
import ResolutionDetails from "./ResolutionDetails";
import TradePanel from "./TradePanel";

interface Props {
  marketPda: string;
}

const TradingPage: React.FC<Props> = async ({ marketPda }) => {
  console.log("TradingPage marketPda:", marketPda);
  const marketData = await getMarketByPda(marketPda);

  if (!marketData) notFound();

  return (
    <div className="mx-auto w-full max-w-360 px-4 py-6 text-zinc-100 sm:px-6">
      <MarketHeader
        expiresAt={marketData.expiresAt}
        question={marketData?.question}
        status={marketData.status}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Left Section */}
        <section className="min-w-0 space-y-6">
          <MarketChart />

          <ResolutionDetails
            resolutionCriteria={marketData.resolutionCriteria}
            resolutionSource={marketData.resolutionSource}
          />
        </section>

        {/* Right Trading Panel */}
        <TradePanel marketPda={marketPda} />
      </div>
    </div>
  );
};

export default TradingPage;
