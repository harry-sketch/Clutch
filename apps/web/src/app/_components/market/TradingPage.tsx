import { notFound } from "next/navigation";
import { getMarketByPda } from "../../../server/modules/market/market.repository";
import { getMarketResolution } from "../../../server/modules/market/resolution.repository";
import MarketAssistant from "./MarketAssistant";
import { MarketChart } from "./MarketChart";
import MarketHeader from "./MarketHeader";
import ResolutionDetails from "./ResolutionDetails";
import RunOfShow from "./RunOfShow";
import TradePanel from "./TradePanel";

interface Props {
	marketPda: string;
}

const TradingPage: React.FC<Props> = async ({ marketPda }) => {
	const marketData = await getMarketByPda(marketPda);

	if (!marketData) notFound();

	const hasResolutionInfo =
		marketData.status === "resolved" ||
		Boolean(await getMarketResolution(marketData.id));

	return (
		<div className="mx-auto flex w-full max-w-360 flex-col px-4 py-4 text-white sm:px-6 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden">
			<MarketHeader
				expiresAt={marketData.expiresAt}
				marketPda={marketData.marketPda}
				marketType={marketData.marketType}
				question={marketData.question}
				status={marketData.status}
			/>

			<div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6 lg:overflow-hidden">
				<section className="flex min-h-0 min-w-0 flex-col gap-4 lg:overflow-y-auto">
					<MarketChart marketPda={marketPda} />

					<MarketAssistant key={marketData.id} marketId={marketData.id} />

					<ResolutionDetails
						resolutionCriteria={marketData.resolutionCriteria}
						resolutionHref={
							hasResolutionInfo
								? `/markets/${marketData.marketPda}/resolution`
								: null
						}
						resolutionSource={marketData.resolutionSource}
					/>
				</section>

				<div className="flex min-h-0 min-w-0 flex-col gap-6 lg:overflow-y-auto">
					<TradePanel marketPda={marketPda} />

					<RunOfShow
						createdAt={marketData.createdAt}
						expiresAt={marketData.expiresAt}
						marketType={marketData.marketType}
						observeAt={marketData.observeAt}
						status={marketData.status}
					/>
				</div>
			</div>
		</div>
	);
};

export default TradingPage;
