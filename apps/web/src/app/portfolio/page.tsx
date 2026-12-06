import PortfolioFlow from "../_components/portfolio/PortfolioFlow";
import PortfolioHeading from "../_components/portfolio/PortfolioHeading";
import PortfolioOverview from "../_components/portfolio/PortfolioOverview/PortfolioOverview";
import PortfolioPositions from "../_components/portfolio/PortfolioPositions";
import PortfolioTradeHistory from "../_components/portfolio/PortfolioTradeHistory";

const PortfolioPage = () => {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8">
      <PortfolioHeading />

      <PortfolioOverview />

      <PortfolioFlow />

      <PortfolioPositions />

      <PortfolioTradeHistory />

      <footer className="mt-10 border-t border-zinc-800 py-6 text-center">
        <p className="text-xs text-zinc-600">Powered by Phix.ai</p>

        <p className="mt-2 text-xs text-zinc-600">
          Preview data · P&L excludes network fees
        </p>
      </footer>
    </main>
  );
};

export default PortfolioPage;
