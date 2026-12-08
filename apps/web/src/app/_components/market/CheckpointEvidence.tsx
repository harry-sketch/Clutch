"use client";

import type { RouterOutputs } from "@web/trpc/react";
import { FiCamera, FiInfo, FiUsers } from "react-icons/fi";

type TCheckpoint = NonNullable<
	RouterOutputs["resolution"]["getDetails"]["checkpoint"]
>;

const SECTION =
	"min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6";

const LABEL = "text-xs font-medium uppercase tracking-wide text-zinc-500";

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
				<div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
					{checkpoint.viewers ? <FiUsers size={20} /> : <FiCamera size={20} />}
				</div>

				<div>
					<h2 className="text-lg font-semibold">Checkpoint evidence</h2>

					<p className="mt-0.5 text-xs text-zinc-500">
						This market is decided only by the stream state at the checkpoint
					</p>
				</div>
			</div>

			<dl className="mt-6 grid gap-4 sm:grid-cols-3">
				{timeline.map((item) => (
					<div className="min-w-0" key={item.label}>
						<dt className={LABEL}>{item.label}</dt>
						<dd className="mt-2 text-sm text-zinc-200">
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
						<div
							className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
							key={item.label}
						>
							<dt className={LABEL}>{item.label}</dt>
							<dd className="mt-2 text-xl font-semibold text-zinc-100">
								{formatCount(item.value)}
							</dd>
						</div>
					))}

					<div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
						<dt className={LABEL}>Read at</dt>
						<dd className="mt-2 text-sm text-zinc-300">
							{formatTime(checkpoint.viewers.observedAt)}
						</dd>
					</div>
				</dl>
			)}

			{!checkpoint.viewers &&
				(checkpoint.frames.length === 0 ? (
					<div className="mt-6 flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
						<FiInfo className="mt-0.5 shrink-0 text-zinc-400" size={16} />

						<p className="text-xs leading-6 text-zinc-400">
							No frames have been stored for this market yet.
						</p>
					</div>
				) : (
					<div className="mt-6 grid gap-4 sm:grid-cols-2">
						{checkpoint.frames.map((frame) => (
							<figure
								className={`overflow-hidden rounded-xl border bg-zinc-950/60 ${
									frame.usedAsEvidence
										? "border-emerald-500/60"
										: "border-zinc-800"
								}`}
								key={frame.id}
							>
								{/* biome-ignore lint/performance/noImgElement: inline data URL frames */}
								<img
									alt={`${frame.kind} frame captured ${formatTime(frame.capturedAt)}`}
									className="aspect-video w-full bg-black object-contain"
									src={frame.dataUrl}
								/>

								<figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-xs text-zinc-400">
									<span className="font-medium text-zinc-200">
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
										<span className="text-emerald-400">Used as evidence</span>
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
