"use client";

import { FiAlertCircle, FiZap } from "react-icons/fi";
import { useStreamInsights } from "../../_hooks/useStreamInsights";

interface Props {
	streamId: string;
}

const sentimentStyles = {
	positive: {
		label: "Positive",
		color: "text-yes-ink",
		dot: "bg-yes",
	},
	negative: {
		label: "Negative",
		color: "text-live-ink",
		dot: "bg-live",
	},
	neutral: {
		label: "Neutral",
		color: "text-accent",
		dot: "bg-accent",
	},
};

const StreamInsights = ({ streamId }: Props) => {
	const { data, isError, isLoading, refetch, isFetching } =
		useStreamInsights(streamId);

	const analysis = data?.analysis;

	const sentiment = analysis ? sentimentStyles[analysis.sentiment] : null;

	return (
		<section className="bg-surface flex shrink-0 flex-col gap-4 p-4 sm:p-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<FiZap className="text-accent" size={18} />

					<h2 className="text-sm font-bold tracking-[0.14em] uppercase">
						AI Stream Insights
					</h2>
				</div>
			</div>

			{isLoading ? (
				<div className="grid animate-pulse gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
					<div className="bg-page flex flex-col gap-4 p-5">
						<div className="bg-line h-4 w-32" />
						<div className="bg-line h-8 w-28" />
						<div className="bg-line h-3 w-full" />
					</div>

					<div className="flex flex-col justify-center gap-3">
						<div className="bg-line h-4 w-28" />
						<div className="bg-line h-3 w-full" />
						<div className="bg-line h-3 w-3/4" />

						<div className="flex gap-2">
							{[1, 2, 3].map((item) => (
								<div className="bg-line h-6 w-16" key={item} />
							))}
						</div>
					</div>
				</div>
			) : isError && !analysis ? (
				<div className="bg-page flex flex-col items-center justify-center gap-3 py-8 text-center">
					<FiAlertCircle className="text-live-ink" size={24} />

					<p className="text-muted text-sm">Unable to load stream insights.</p>

					<button
						className="border-line-strong text-soft hover:bg-line hover:border-accent inline-flex min-h-11 items-center justify-center border px-4 py-2 text-sm font-bold tracking-wider uppercase transition-colors disabled:opacity-50"
						disabled={isFetching}
						onClick={() => void refetch()}
						type="button"
					>
						{isFetching ? "Retrying..." : "Try again"}
					</button>
				</div>
			) : !analysis ? (
				<div className="border-line flex flex-col items-center justify-center gap-2 border border-dashed py-8 text-center">
					<FiZap className="text-muted" size={24} />

					<p className="text-soft text-sm font-medium">
						No insights available yet
					</p>

					<p className="text-muted text-xs">
						AI-generated insights will appear here when available.
					</p>
				</div>
			) : (
				<div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
					<div className="bg-page flex flex-col justify-center gap-4 p-5">
						<span className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
							Audience Sentiment
						</span>

						<div className="flex items-center gap-3">
							<span
								className={`h-3 w-3 shrink-0 rounded-full ${
									sentiment?.dot ?? "bg-muted"
								}`}
							/>

							<span
								className={`font-display text-4xl leading-none uppercase ${
									sentiment?.color ?? "text-muted"
								}`}
							>
								{sentiment?.label ?? "Unknown"}
							</span>
						</div>

						<p className="text-soft text-xs leading-relaxed">
							Based on AI analysis of audience conversations.
						</p>
					</div>

					<div className="flex min-w-0 flex-col justify-center gap-3">
						<h3 className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
							Stream Summary
						</h3>

						<p className="text-soft text-xs leading-relaxed wrap-break-word sm:text-sm">
							{analysis.summary || "No summary available."}
						</p>

						{analysis.trendingTopics.length > 0 && (
							<div className="flex flex-col gap-2">
								<span className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
									Trending Topics
								</span>

								<div className="flex flex-wrap gap-2">
									{analysis.trendingTopics.map((topic) => (
										<span
											className="text-page bg-white px-2.5 py-1 text-sm font-bold tracking-wider uppercase"
											key={`${topic}`}
										>
											{topic}
										</span>
									))}
								</div>
							</div>
						)}
					</div>
				</div>
			)}
		</section>
	);
};

export default StreamInsights;
