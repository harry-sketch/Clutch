"use client";

import { FiAlertCircle, FiAlertTriangle, FiRefreshCw } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi2";
import { api, type RouterOutputs } from "../../../trpc/react";
import { usePhixWallet } from "../../_hooks/usePhixWallet";
import MarketFactor from "./MarketFactor";

export type TAnalysis = RouterOutputs["ai"]["analyzeMarket"]["analysis"];
export type TFactor = TAnalysis["supportingYes"][number];

interface Props {
	marketId: string;
}

export const formatTime = (date: Date) =>
	`${new Intl.DateTimeFormat("en-IN", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Asia/Kolkata",
	}).format(date)} IST`;

const qualityStyles = {
	low: "border-live/60 bg-live/10 text-live-ink",
	moderate: "border-accent/50 bg-accent/10 text-accent",
	high: "border-yes/60 bg-yes/10 text-yes-ink",
};

const MarketAssistant = ({ marketId }: Props) => {
	const { ready, authenticated, login } = usePhixWallet();

	const utils = api.useUtils();

	const { data: saved, isLoading } = api.ai.getMarketAnalysis.useQuery({
		marketId,
	});

	const { mutate, isPending, isError } = api.ai.analyzeMarket.useMutation({
		onSuccess: (data) => utils.ai.getMarketAnalysis.setData({ marketId }, data),
	});

	const analysis = saved?.analysis;

	const analyze = () => {
		if (isPending) return;

		if (!authenticated) {
			login();
			return;
		}

		mutate({ marketId });
	};

	return (
		<section className="bg-surface flex shrink-0 flex-col gap-5 p-4 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<span className="bg-accent text-page flex size-10 items-center justify-center">
						<HiOutlineSparkles size={18} />
					</span>

					<div>
						<h2 className="font-display text-2xl leading-tight uppercase">
							Clutch Market Assistant
						</h2>

						<p className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
							Market intelligence
						</p>
					</div>
				</div>

				{saved && (
					<div className="flex items-center gap-3">
						<span className="text-muted text-xs">
							Last updated {formatTime(saved.updatedAt)}
						</span>

						<button
							aria-busy={isPending}
							className="border-line-strong text-soft hover:bg-line hover:border-accent flex min-h-11 cursor-pointer items-center gap-1.5 border px-3 py-2 text-sm font-bold tracking-wider uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-50"
							disabled={isPending}
							onClick={analyze}
							type="button"
						>
							<FiRefreshCw
								className={isPending ? "animate-spin" : undefined}
								size={12}
							/>

							{isPending ? "Analyzing..." : "Refresh Analysis"}
						</button>
					</div>
				)}
			</div>

			{analysis ? (
				<>
					{isError && (
						<p
							className="border-live bg-live/10 text-live-ink border-l-4 p-3 text-xs"
							role="alert"
						>
							Refresh failed. Showing the previous analysis.
						</p>
					)}

					{analysis.insufficientEvidence && (
						<div className="border-accent bg-accent/10 flex items-start gap-2.5 border-l-4 p-3">
							<FiAlertTriangle
								className="text-accent mt-0.5 shrink-0"
								size={16}
							/>

							<div>
								<p className="text-accent text-sm font-bold tracking-wider uppercase">
									Insufficient evidence
								</p>

								<p className="text-muted mt-1 text-xs">
									There is not enough evidence yet to meaningfully assess this
									market.
								</p>
							</div>
						</div>
					)}

					<div>
						<h3 className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
							Market overview
						</h3>

						<p className="text-soft mt-2 text-base leading-7 wrap-break-word">
							{analysis.summary}
						</p>
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<MarketFactor factors={analysis.supportingYes} side="yes" />
						<MarketFactor factors={analysis.supportingNo} side="no" />
					</div>

					{analysis.uncertainties.length > 0 && (
						<div className="bg-page p-4">
							<h3 className="text-muted flex items-center gap-2 text-sm font-bold tracking-[0.14em] uppercase">
								<FiAlertTriangle className="text-accent" size={14} />
								Uncertainty
							</h3>

							<ul className="mt-3 flex flex-col gap-2">
								{analysis.uncertainties.map((item) => (
									<li className="flex gap-2.5" key={item}>
										<span className="bg-accent mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" />

										<p className="text-muted text-sm leading-relaxed wrap-break-word">
											{item}
										</p>
									</li>
								))}
							</ul>
						</div>
					)}

					<div className="border-line grid gap-4 border-t pt-5 md:grid-cols-2">
						<div>
							<p className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
								Evidence quality
							</p>

							<span
								className={`mt-2 inline-block border px-3 py-1 text-xs font-bold tracking-wider uppercase ${qualityStyles[analysis.evidenceQuality]}`}
							>
								{analysis.evidenceQuality}
							</span>

							<p className="text-muted mt-2 text-xs leading-relaxed wrap-break-word">
								{analysis.evidenceQualityReason}
							</p>
						</div>

						<div>
							<p className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
								Sources
							</p>

							{analysis.sources.length === 0 ? (
								<p className="text-muted mt-2 text-xs">
									No evidence sources available.
								</p>
							) : (
								<ul className="mt-2 flex flex-col gap-2">
									{analysis.sources.map((source) => (
										<li className="text-muted text-xs" key={source.type}>
											<span className="font-semibold text-white">
												{source.label}
											</span>
											{` · ${source.detail}`}
											{source.timestamp && ` · ${formatTime(source.timestamp)}`}
										</li>
									))}
								</ul>
							)}
						</div>
					</div>
				</>
			) : isPending || isLoading ? (
				<div className="flex animate-pulse flex-col gap-4">
					<div className="flex flex-col gap-2">
						<div className="bg-line h-3 w-full" />
						<div className="bg-line h-3 w-3/4" />
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<div className="bg-line h-28" />
						<div className="bg-line h-28" />
					</div>

					<div className="bg-line h-16" />
				</div>
			) : isError ? (
				<div className="bg-page flex flex-col items-center justify-center gap-3 py-8 text-center">
					<FiAlertCircle className="text-live-ink" size={24} />

					<p className="text-muted text-sm">
						Unable to analyze this market right now.
					</p>

					<button
						className="border-line-strong text-soft hover:bg-line hover:border-accent inline-flex min-h-11 cursor-pointer items-center justify-center border px-4 py-2 text-sm font-bold tracking-wider uppercase transition-colors"
						onClick={analyze}
						type="button"
					>
						Try again
					</button>
				</div>
			) : (
				<div className="border-line flex flex-col items-center justify-center gap-3 border border-dashed py-8 text-center">
					<p className="text-muted max-w-md text-sm">
						Get a neutral, evidence-based breakdown of this market from
						livestream chat, stream insights and video observations.
					</p>

					<button
						className="bg-accent text-page flex min-h-11 cursor-pointer items-center gap-2 px-5 text-sm font-bold tracking-[0.12em] uppercase transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!ready}
						onClick={analyze}
						type="button"
					>
						<HiOutlineSparkles size={16} />

						{ready && !authenticated
							? "Sign in to analyze"
							: "Generate Analysis"}
					</button>
				</div>
			)}

			<p className="text-muted text-xs">
				AI-generated analysis based on available evidence. Not a trading
				recommendation.
			</p>
		</section>
	);
};

export default MarketAssistant;
