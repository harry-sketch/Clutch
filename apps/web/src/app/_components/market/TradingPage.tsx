import { notFound } from "next/navigation";
import { getMarketByPda } from "../../../server/modules/market/market.repository";
import { getMarketResolution } from "../../../server/modules/market/resolution.repository";
import { findStreamKeyById } from "../../../server/modules/stream/stream.repository";
import StreamPlayer from "../stream/StreamPlayer";
// Market Assistant is temporarily hidden. To re-enable it, restore this import
// and the <MarketAssistant /> render below.
// import MarketAssistant from "./MarketAssistant";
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

	const [resolution, stream] = await Promise.all([
		marketData.status === "resolved"
			? null
			: getMarketResolution(marketData.id),
		findStreamKeyById(marketData.streamId),
	]);

	const hasResolutionInfo =
		marketData.status === "resolved" || Boolean(resolution);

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
					{/* Server-rendered and keyed by the stream only, so price, balance,
					    quote and countdown updates never remount or restart it. */}
					{stream?.platform === "youtube" && (
						<div className="flex shrink-0 flex-col">
							<StreamPlayer
								className="aspect-video w-full"
								identifier={stream.identifier}
								platform={stream.platform}
							/>

							<div className="bg-surface text-muted flex items-center justify-between gap-3 px-3 py-2 text-xs font-bold tracking-[0.14em] uppercase">
								<span>Livestream</span>
								<a
									className="hover:text-accent transition-colors"
									href={`https://www.youtube.com/watch?v=${encodeURIComponent(stream.identifier)}`}
									rel="noopener noreferrer"
									target="_blank"
								>
									Not playing? Watch on YouTube ↗
								</a>
							</div>
						</div>
					)}

					<MarketChart marketPda={marketPda} />

					{/* Temporarily hidden (see the import above).
					<MarketAssistant key={marketData.id} marketId={marketData.id} />
					*/}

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
