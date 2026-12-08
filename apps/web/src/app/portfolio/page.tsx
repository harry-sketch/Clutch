"use client";

import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCreditCard } from "react-icons/fi";
import PortfolioClaimHistory from "../_components/portfolio/PortfolioClaimHistory";
import PortfolioFlow from "../_components/portfolio/PortfolioFlow";
import PortfolioHeading from "../_components/portfolio/PortfolioHeading";
import PortfolioOverview from "../_components/portfolio/PortfolioOverview/PortfolioOverview";
import PortfolioPositions from "../_components/portfolio/PortfolioPositions";
import PortfolioTradeHistory from "../_components/portfolio/PortfolioTradeHistory";
import { usePhixWallet } from "../_hooks/usePhixWallet";

const PortfolioPage = () => {
	const { ready, authenticated, isConnected, login } = usePhixWallet();

	const router = useRouter();

	return (
		<section className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8">
			<button
				className="text-muted hover:text-accent mb-3 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-bold tracking-[0.12em] uppercase transition"
				onClick={() => router.back()}
				type="button"
			>
				<FiArrowLeft size={16} />
				Back to Stream
			</button>
			<PortfolioHeading />

			{!ready ? (
				<div className="mt-8 space-y-5">
					<div className="bg-surface h-40 animate-pulse" />
					<div className="bg-surface h-80 animate-pulse" />
				</div>
			) : !authenticated || !isConnected ? (
				<div className="bg-surface mt-8 flex min-h-100 flex-col items-center justify-center p-8 text-center">
					<div className="bg-page mb-5 flex size-16 items-center justify-center">
						<FiCreditCard className="text-muted size-7" />
					</div>

					<h2 className="font-display text-2xl leading-tight text-white uppercase">
						Connect your wallet
					</h2>

					<p className="text-muted mt-3 max-w-sm text-sm leading-relaxed">
						Connect your wallet to view your investments, market positions and
						trading history.
					</p>

					<button
						className="text-page bg-accent mt-6 cursor-pointer px-6 py-3 text-sm font-bold tracking-[0.12em] uppercase transition hover:bg-white"
						onClick={() => login()}
						type="button"
					>
						Connect Wallet
					</button>
				</div>
			) : (
				<>
					<PortfolioOverview />

					<PortfolioFlow />

					<PortfolioPositions />

					<PortfolioTradeHistory />
					<PortfolioClaimHistory />
				</>
			)}

			<footer className="border-line mt-10 border-t py-6 text-center">
				<p className="text-muted text-xs">Powered by Clutch</p>

				<p className="text-muted mt-2 text-xs">P&L excludes network fees</p>
			</footer>
		</section>
	);
};

export default PortfolioPage;
