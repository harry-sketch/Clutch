import { MarketChart } from "./MarketChart";
import MarketHeader from "./MarketHeader";
import ResolutionDetails from "./ResolutionDetails";
import TradePanel from "./TradePanel";

const TradingPage = () => {
	return (
		<div className="mx-auto w-full max-w-360 px-4 py-6 text-zinc-100 sm:px-6">
			<MarketHeader />

			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
				{/* Left Section */}
				<section className="min-w-0 space-y-6">
					<MarketChart />

					<ResolutionDetails />
				</section>

				{/* Right Trading Panel */}
				<TradePanel />
			</div>
		</div>
	);
};

export default TradingPage;
