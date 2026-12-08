"use client";

import { formatMarketQuestion, MarketCountdown } from "@phix/shared";
import { useMarketData } from "@web/app/_hooks/useMarketData";
import { useEffect, useState } from "react";

interface Props {
	expiresAt: Date;
	question: string;
	status: "active" | "expired" | "resolved";
	marketPda: string;
}

const statusConfig = {
	active: {
		label: "Active Market",
		className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
	},
	expired: {
		label: "Awaiting Resolution",
		className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
	},
	resolved: {
		label: "Resolved Market",
		className: "border-blue-500/20 bg-blue-500/10 text-blue-400",
	},
};

const expiredLabels = {
	awaiting_resolution: "Awaiting Resolution",
	needs_review: "Needs Review",
	recommended: "Pending Approval",
	approved: "Awaiting Settlement",
	rejected: "Recommendation Rejected",
};

const MarketHeader = ({ question, expiresAt, status, marketPda }: Props) => {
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

	return (
		<div className="mb-4 flex shrink-0 flex-col gap-2">
			<div className="flex flex-wrap items-center gap-3">
				<span
					className={`rounded-md border px-3 py-1 text-xs font-medium ${config.className}`}
				>
					{effectiveStatus === "expired" && data?.resolutionStage
						? expiredLabels[data.resolutionStage]
						: config.label}
				</span>

				{effectiveStatus === "active" && <MarketCountdown expiresAt={expiry} />}
			</div>

			<h1 className="max-w-5xl text-xl leading-snug font-semibold sm:text-2xl">
				{formatMarketQuestion(question)}
			</h1>

			<p className="text-xs text-zinc-400 sm:text-sm">
				{effectiveStatus === "resolved"
					? "Market resolved"
					: `${effectiveStatus === "active" ? "Ends on" : "Expired on"}: ${formattedExpiry} IST`}
			</p>
		</div>
	);
};

export default MarketHeader;
