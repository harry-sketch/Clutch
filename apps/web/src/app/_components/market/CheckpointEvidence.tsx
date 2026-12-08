"use client";

import type { RouterOutputs } from "@web/trpc/react";
import { FiCamera, FiInfo, FiUsers } from "react-icons/fi";

type TCheckpoint = NonNullable<
	RouterOutputs["resolution"]["getDetails"]["checkpoint"]
>;

const SECTION = "min-w-0 bg-surface p-5 sm:p-6";

const LABEL = "text-xs font-bold uppercase tracking-[0.14em] text-muted";

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
	dateStyle: "medium",
	timeStyle: "medium",
	timeZone: "Asia/Kolkata",
});

const formatTime = (value: Date | string | null | undefined) => {
	if (!value) return "—";

	const date = new Date(value);

	return Number.isNaN(date.getTime())
		? "—"
		: `${timeFormatter.format(date)} IST`;
};

const formatCount = (value: number | null) =>
	value === null ? "—" : value.toLocaleString("en-US");

const CheckpointEvidence = ({ checkpoint }: { checkpoint: TCheckpoint }) => {
	const timeline = [
		{ label: "Trading closed", value: checkpoint.tradingClosesAt },
		{ label: "Checkpoint", value: checkpoint.observeAt },
		{ label: "Evidence window ends", value: checkpoint.windowEnd },
	];

	return (
		<section className={SECTION}>
			<div className="flex items-center gap-3">
				<div className="bg-accent text-page flex size-10 shrink-0 items-center justify-center">
					{checkpoint.viewers ? <FiUsers size={20} /> : <FiCamera size={20} />}
				</div>

				<div>
					<h2 className="font-display text-2xl leading-tight uppercase">
						Checkpoint evidence
					</h2>

					<p className="text-muted mt-0.5 text-xs">
						This market is decided only by the stream state at the checkpoint
					</p>
				</div>
			</div>

			<dl className="mt-6 grid gap-4 sm:grid-cols-3">
				{timeline.map((item) => (
					<div className="min-w-0" key={item.label}>
						<dt className={LABEL}>{item.label}</dt>
						<dd className="mt-2 text-sm text-white">
							{formatTime(item.value)}
						</dd>
					</div>
				))}
			</dl>

			{checkpoint.viewers && (
				<dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
					{[
						{ label: "At creation", value: checkpoint.viewers.baseline },
						{ label: "Target", value: checkpoint.viewers.target },
						{ label: "At checkpoint", value: checkpoint.viewers.observed },
					].map((item) => (
						<div className="bg-page p-4" key={item.label}>
							<dt className={LABEL}>{item.label}</dt>
							<dd className="font-display mt-2 text-2xl text-white uppercase">
								{formatCount(item.value)}
							</dd>
						</div>
					))}

					<div className="bg-page p-4">
						<dt className={LABEL}>Read at</dt>
						<dd className="text-soft mt-2 text-sm">
							{formatTime(checkpoint.viewers.observedAt)}
						</dd>
					</div>
				</dl>
			)}

			{!checkpoint.viewers &&
				(checkpoint.frames.length === 0 ? (
					<div className="bg-page mt-6 flex items-start gap-3 p-4">
						<FiInfo className="text-muted mt-0.5 shrink-0" size={16} />

						<p className="text-muted text-xs leading-6">
							No frames have been stored for this market yet.
						</p>
					</div>
				) : (
					<div className="mt-6 grid gap-4 sm:grid-cols-2">
						{checkpoint.frames.map((frame) => (
							<figure
								className={`bg-page overflow-hidden border-2 ${
									frame.usedAsEvidence ? "border-accent" : "border-transparent"
								}`}
								key={frame.id}
							>
								{/* biome-ignore lint/performance/noImgElement: inline data URL frames */}
								<img
									alt={`${frame.kind} frame captured ${formatTime(frame.capturedAt)}`}
									className="aspect-video w-full bg-black object-contain"
									src={frame.dataUrl}
								/>

								<figcaption className="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-xs">
									<span className="font-medium text-white">
										{frame.kind === "baseline"
											? "At market creation"
											: "At checkpoint"}
									</span>
									<span>{formatTime(frame.capturedAt)}</span>
									<span>
										{frame.source === "server"
											? "Server capture"
											: "Extension upload"}
									</span>
									{frame.usedAsEvidence && (
										<span className="bg-accent text-page px-1.5 py-0.5 font-bold tracking-wider uppercase">
											Used as evidence
										</span>
									)}
								</figcaption>
							</figure>
						))}
					</div>
				))}
		</section>
	);
};

export default CheckpointEvidence;
