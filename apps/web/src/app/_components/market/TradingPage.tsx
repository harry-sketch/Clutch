import { notFound } from "next/navigation";
import { getMarketByPda } from "../../../server/modules/market/market.repository";
import { getMarketResolution } from "../../../server/modules/market/resolution.repository";
// import MarketAssistant from "./MarketAssistant";
import { MarketChart } from "./MarketChart";
import MarketHeader from "./MarketHeader";
import ResolutionDetails from "./ResolutionDetails";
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
		<div className="mx-auto flex w-full max-w-360 flex-col px-4 py-4 text-zinc-100 sm:px-6 lg:h-[calc(100dvh-64px)] lg:overflow-hidden">
			<MarketHeader
				expiresAt={marketData.expiresAt}
				marketPda={marketData.marketPda}
				question={marketData.question}
				status={marketData.status}
			/>

			<div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden">
				<section className="flex min-h-0 min-w-0 flex-col gap-4 lg:overflow-y-auto">
					<MarketChart marketPda={marketPda} />

					{/* TODO: Re-enable Market Assistant after database persistence is implemented (deferred until after the hackathon). */}
					{/* <MarketAssistant key={marketData.id} marketId={marketData.id} /> */}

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

				<TradePanel marketPda={marketPda} />
			</div>
		</div>
	);
};

export default TradingPage;
