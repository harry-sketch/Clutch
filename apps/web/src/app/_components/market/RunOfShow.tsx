"use client";

import { useEffect, useState } from "react";

interface Props {
	createdAt: Date;
	expiresAt: Date;
	observeAt: Date | null;
	status: "active" | "expired" | "resolved";
	marketType: "legacy" | "visual_checkpoint" | "viewer_count";
}

// Rough time from the checkpoint to settlement, shown as an estimate only.
const RESULT_ESTIMATE_MS = 90_000;

const formatOffset = (ms: number) => {
	const totalSeconds = Math.max(0, Math.round(ms / 1000));

	return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
};

const clockFormatter = new Intl.DateTimeFormat("en-IN", {
	timeStyle: "short",
	timeZone: "Asia/Kolkata",
});

/**
 * Broadcast "run of show": the market's checkpoint timeline, derived from
 * the market's own timestamps.
 */
const RunOfShow = ({
	createdAt,
	expiresAt,
	observeAt,
	status,
	marketType,
}: Props) => {
	const [now, setNow] = useState<number | null>(null);

	useEffect(() => {
		setNow(Date.now());
		const intervalId = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(intervalId);
	}, []);

	const start = createdAt.getTime();

	const rows = [
		{
			key: "open",
			at: start,
			label: "Trading open",
			approx: false,
		},
		{
			key: "close",
			at: expiresAt.getTime(),
			label:
				now !== null && now >= expiresAt.getTime()
					? "Trading closed"
					: "Trading closes",
			approx: false,
		},
		...(observeAt
			? [
					{
						key: "checkpoint",
						at: observeAt.getTime(),
						label:
							marketType === "viewer_count"
								? "Checkpoint viewer count read"
								: "Checkpoint frame captured",
						approx: false,
					},
					{
						key: "result",
						at: observeAt.getTime() + RESULT_ESTIMATE_MS,
						label: "Final result & payout",
						approx: true,
					},
				]
			: []),
	];

	const currentIndex =
		status === "resolved"
			? rows.length - 1
			: now === null
				? -1
				: rows.reduce(
						(current, row, index) => (row.at <= now ? index : current),
						0,
					);

	return (
		<section aria-labelledby="run-of-show-heading" className="flex flex-col">
			<h2
				className="text-muted pb-2 text-sm font-bold tracking-[0.2em] uppercase"
				id="run-of-show-heading"
			>
				Run of show
			</h2>

			<ol className="flex flex-col">
				{rows.map((row, index) => {
					const isCurrent = index === currentIndex;
					const isPast = currentIndex !== -1 && index < currentIndex;

					return (
						<li
							aria-current={isCurrent ? "step" : undefined}
							className="border-line flex items-center justify-between gap-4 border-t py-2.5 text-base font-semibold"
							key={row.key}
						>
							<time
								className={`tabular-nums ${
									isCurrent
										? "text-accent"
										: isPast
											? "text-muted"
											: "text-white"
								}`}
								dateTime={new Date(row.at).toISOString()}
								title={`${clockFormatter.format(row.at)} IST`}
							>
								{isCurrent ? (
									<>
										<span aria-hidden="true">● </span>
										{status === "resolved" ? "FINAL" : "NOW"}
									</>
								) : (
									`${row.approx ? "~" : ""}${formatOffset(row.at - start)}`
								)}
							</time>

							<span
								className={`text-right ${isCurrent ? "text-white" : "text-muted"}`}
							>
								{row.label}
							</span>
						</li>
					);
				})}
			</ol>
		</section>
	);
};

export default RunOfShow;
