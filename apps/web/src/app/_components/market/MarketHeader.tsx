"use client";

import { formatMarketQuestion, MarketCountdown } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useEffect, useState } from "react";

interface Props {
	expiresAt: Date;
	question: string;
	status: "active" | "expired" | "resolved";
	marketPda: string;
	marketType?: "legacy" | "visual_checkpoint" | "viewer_count";
}

const statusConfig = {
	active: {
		label: "Active Market",
		className: "bg-live text-white",
	},
	expired: {
		label: "Awaiting Resolution",
		className: "bg-accent text-page",
	},
	resolved: {
		label: "Resolved Market",
		className: "bg-white text-page",
	},
};

const expiredLabels = {
	awaiting_resolution: "Awaiting Resolution",
	needs_review: "Needs Review",
	recommended: "Pending Approval",
	approved: "Awaiting Settlement",
	rejected: "Recommendation Rejected",
};

const MarketHeader = ({
	question,
	expiresAt,
	status,
	marketPda,
	marketType,
}: Props) => {
	const { data } = useMarketData(marketPda);

	const marketStatus = data?.status ?? status;
	const expiry = new Date(data?.expiresAt ?? expiresAt);
	const expiryTime = expiry.getTime();

	const [now, setNow] = useState<number | null>(null);

	useEffect(() => {
		setNow(Date.now());

		if (marketStatus !== "active") return;

		const timeout = setTimeout(
			() => setNow(Date.now()),
			Math.max(0, expiryTime - Date.now()),
		);

		return () => clearTimeout(timeout);
	}, [expiryTime, marketStatus]);

	const effectiveStatus =
		marketStatus === "active" && now !== null && now >= expiryTime
			? "expired"
			: marketStatus;

	const config = statusConfig[effectiveStatus];

	const formattedExpiry = new Intl.DateTimeFormat("en-IN", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Asia/Kolkata",
	}).format(expiry);

	const isViewerMarket = marketType === "viewer_count";

	return (
		<div className="mb-4 flex shrink-0 flex-col">
			<div className="bg-surface flex min-h-12 items-stretch justify-between">
				<span
					className={`flex items-center gap-2 px-3 text-sm font-bold tracking-[0.14em] uppercase sm:px-4 ${config.className}`}
				>
					{effectiveStatus === "active" && (
						<span className="size-2 rounded-full bg-white motion-safe:animate-pulse" />
					)}
					{effectiveStatus === "expired" && data?.resolutionStage
						? expiredLabels[data.resolutionStage]
						: config.label}
				</span>

				{effectiveStatus === "active" && (
					<div className="bg-accent flex items-center px-3 sm:px-4">
						<MarketCountdown
							className="font-display text-page! gap-2! text-xl! leading-none uppercase sm:text-2xl!"
							expiresAt={expiry}
						/>
					</div>
				)}
			</div>

			<div className="mt-4 flex flex-col">
				<span
					className={`self-start px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white uppercase ${
						isViewerMarket ? "bg-viewers" : "bg-live"
					}`}
				>
					{isViewerMarket ? "Viewers call" : "The call"}
				</span>

				<h1 className="font-display text-page bg-white px-3.5 py-3 text-2xl leading-tight uppercase sm:px-5 sm:py-4 sm:text-4xl">
					{formatMarketQuestion(question)}
				</h1>
			</div>

			<p className="text-muted mt-2 text-sm font-semibold tracking-wider uppercase">
				{effectiveStatus === "resolved"
					? "Market resolved"
					: `${effectiveStatus === "active" ? "Ends on" : "Expired on"}: ${formattedExpiry} IST`}
			</p>
		</div>
	);
};

export default MarketHeader;
