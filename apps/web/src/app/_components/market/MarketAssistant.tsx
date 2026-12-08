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
	low: "border-red-500/20 bg-red-500/10 text-red-400",
	moderate: "border-amber-500/20 bg-amber-500/10 text-amber-400",
	high: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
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
		<section className="flex shrink-0 flex-col gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
						<HiOutlineSparkles size={18} />
					</span>

					<div>
						<h2 className="text-lg leading-tight font-semibold">
							Clutch Market Assistant
						</h2>

						<p className="text-xs text-zinc-500">Market intelligence</p>
					</div>
				</div>

				{saved && (
					<div className="flex items-center gap-3">
						<span className="text-xs text-zinc-500">
							Last updated {formatTime(saved.updatedAt)}
						</span>

						<button
							aria-busy={isPending}
							className="flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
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
							className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-400"
							role="alert"
						>
							Refresh failed. Showing the previous analysis.
						</p>
					)}

					{analysis.insufficientEvidence && (
						<div className="flex items-start gap-2.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
							<FiAlertTriangle
								className="mt-0.5 shrink-0 text-amber-400"
								size={16}
							/>

							<div>
								<p className="text-sm font-medium text-amber-400">
									Insufficient evidence
								</p>

								<p className="mt-1 text-xs text-zinc-400">
									There is not enough evidence yet to meaningfully assess this
									market.
								</p>
							</div>
						</div>
					)}

					<div>
						<h3 className="text-sm font-medium">Market overview</h3>

						<p className="mt-2 text-sm leading-7 wrap-break-word text-zinc-400">
							{analysis.summary}
						</p>
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<MarketFactor factors={analysis.supportingYes} side="yes" />
						<MarketFactor factors={analysis.supportingNo} side="no" />
					</div>

					{analysis.uncertainties.length > 0 && (
						<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
							<h3 className="flex items-center gap-2 text-sm font-medium">
								<FiAlertTriangle className="text-amber-400" size={14} />
								Uncertainty
							</h3>

							<ul className="mt-3 flex flex-col gap-2">
								{analysis.uncertainties.map((item) => (
									<li className="flex gap-2.5" key={item}>
										<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />

										<p className="text-sm leading-relaxed wrap-break-word text-zinc-400">
											{item}
										</p>
									</li>
								))}
							</ul>
						</div>
					)}

					<div className="grid gap-4 border-t border-zinc-800 pt-5 md:grid-cols-2">
						<div>
							<p className="text-xs text-zinc-500">Evidence quality</p>

							<span
								className={`mt-2 inline-block rounded-md border px-3 py-1 text-xs font-medium capitalize ${qualityStyles[analysis.evidenceQuality]}`}
							>
								{analysis.evidenceQuality}
							</span>

							<p className="mt-2 text-xs leading-relaxed wrap-break-word text-zinc-400">
								{analysis.evidenceQualityReason}
							</p>
						</div>

						<div>
							<p className="text-xs text-zinc-500">Sources</p>

							{analysis.sources.length === 0 ? (
								<p className="mt-2 text-xs text-zinc-400">
									No evidence sources available.
								</p>
							) : (
								<ul className="mt-2 flex flex-col gap-2">
									{analysis.sources.map((source) => (
										<li className="text-xs text-zinc-400" key={source.type}>
											<span className="text-emerald-400">{source.label}</span>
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
						<div className="h-3 w-full rounded bg-zinc-800" />
						<div className="h-3 w-3/4 rounded bg-zinc-800" />
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<div className="h-28 rounded-xl bg-zinc-800" />
						<div className="h-28 rounded-xl bg-zinc-800" />
					</div>

					<div className="h-16 rounded-xl bg-zinc-800" />
				</div>
			) : isError ? (
				<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/50 py-8 text-center">
					<FiAlertCircle className="text-red-400" size={24} />

					<p className="text-sm text-zinc-400">
						Unable to analyze this market right now.
					</p>

					<button
						className="cursor-pointer rounded-md border border-zinc-700 px-4 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-zinc-800"
						onClick={analyze}
						type="button"
					>
						Try again
					</button>
				</div>
			) : (
				<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-zinc-800 py-8 text-center">
					<p className="max-w-md text-sm text-zinc-400">
						Get a neutral, evidence-based breakdown of this market from
						livestream chat, stream insights and video observations.
					</p>

					<button
						className="flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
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

			<p className="text-xs text-zinc-500">
				AI-generated analysis based on available evidence. Not a trading
				recommendation.
			</p>
		</section>
	);
};

export default MarketAssistant;
