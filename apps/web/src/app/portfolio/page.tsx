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
				className="mb-5 flex w-fit cursor-pointer items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-emerald-400"
				onClick={() => router.back()}
				type="button"
			>
				<FiArrowLeft size={16} />
				Back to Stream
			</button>
			<PortfolioHeading />

			{!ready ? (
				<div className="mt-8 space-y-5">
					<div className="h-40 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900" />
					<div className="h-80 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900" />
				</div>
			) : !authenticated || !isConnected ? (
				<div className="mt-8 flex min-h-100 flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center">
					<div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
						<FiCreditCard className="size-7 text-zinc-400" />
					</div>

					<h2 className="text-xl font-semibold text-white">
						Connect your wallet
					</h2>

					<p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-500">
						Connect your wallet to view your investments, market positions and
						trading history.
					</p>

					<button
						className="mt-6 cursor-pointer rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200"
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

			<footer className="mt-10 border-t border-zinc-800 py-6 text-center">
				<p className="text-xs text-zinc-600">Powered by Phix.ai</p>

				<p className="mt-2 text-xs text-zinc-600">P&L excludes network fees</p>
			</footer>
		</section>
	);
};

export default PortfolioPage;
