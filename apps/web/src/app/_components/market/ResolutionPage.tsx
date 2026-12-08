"use client";

import { formatMarketQuestion } from "@phix/shared";
import { api } from "@web/trpc/react";
import Link from "next/link";
import {
	FiAlertCircle,
	FiArrowLeft,
	FiCheck,
	FiChevronDown,
	FiClock,
	FiExternalLink,
	FiEye,
	FiFileText,
	FiInfo,
	FiLayers,
	FiShield,
	FiX,
} from "react-icons/fi";

import CheckpointEvidence from "./CheckpointEvidence";

interface Props {
	marketPda: string;
}

const STAGE_CONFIG = {
	settled: {
		status: "Settled on-chain",
		className: "text-emerald-400",
		outcomeLabel: "Final outcome",
		fallback: "—",
		description: "This outcome has been approved and settled on Solana.",
	},
	approved: {
		status: "Awaiting settlement",
		className: "text-amber-400",
		outcomeLabel: "Approved outcome",
		fallback: "—",
		description:
			"The outcome has been approved but is not yet settled on-chain.",
	},
	recommended: {
		status: "Pending approval",
		className: "text-amber-400",
		outcomeLabel: "AI recommendation",
		fallback: "—",
		description: "This recommendation is not final and may change.",
	},
	needs_review: {
		status: "Needs review",
		className: "text-amber-400",
		outcomeLabel: "Market outcome",
		fallback: "Needs review",
		description:
			"The available evidence was insufficient to determine an outcome.",
	},
	rejected: {
		status: "Recommendation rejected",
		className: "text-red-400",
		outcomeLabel: "Market outcome",
		fallback: "Rejected",
		description:
			"The AI recommendation was rejected. No outcome has been finalized.",
	},
	awaiting_resolution: {
		status: "Awaiting resolution",
		className: "text-amber-400",
		outcomeLabel: "Market outcome",
		fallback: "Pending",
		description: "The market has expired and is awaiting resolution.",
	},
	active: {
		status: "Active market",
		className: "text-emerald-400",
		outcomeLabel: "Market outcome",
		fallback: "Active",
		description:
			"Resolution details will become available after trading closes.",
	},
} as const;

const OBSERVATION_STATUS_LABEL = {
	confirmed: "AI-confirmed observation",
	candidate: "Candidate observation",
	not_observed: "Not observed",
	not_assessable: "Not assessable",
} as const;

type TStepState = "done" | "attention" | "failed" | "pending";

const STEP_STYLE: Record<
	TStepState,
	{
		icon: React.ReactNode;
		circle: string;
		value: string;
	}
> = {
	done: {
		icon: <FiCheck size={16} />,
		circle: "bg-emerald-500/10 text-emerald-400",
		value: "text-emerald-400",
	},
	attention: {
		icon: <FiAlertCircle size={16} />,
		circle: "bg-amber-500/10 text-amber-400",
		value: "text-amber-400",
	},
	failed: {
		icon: <FiX size={16} />,
		circle: "bg-red-500/10 text-red-400",
		value: "text-red-400",
	},
	pending: {
		icon: <FiClock size={16} />,
		circle: "bg-zinc-800 text-zinc-500",
		value: "text-zinc-500",
	},
};

const SECTION =
	"min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6";

const LABEL = "text-xs font-medium uppercase tracking-wide text-zinc-500";

const PROSE = "break-words whitespace-pre-wrap text-sm leading-7 text-zinc-300";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
	dateStyle: "medium",
	timeStyle: "medium",
	timeZone: "Asia/Kolkata",
});

const formatDate = (value: Date | string | null | undefined) => {
	if (!value) return "—";

	const date = new Date(value);

	return Number.isNaN(date.getTime())
		? "—"
		: `${dateFormatter.format(date)} IST`;
};

const outcomeClassName = (outcome: string | null | undefined) =>
	outcome === "YES"
		? "text-emerald-400"
		: outcome === "NO"
			? "text-red-400"
			: "text-zinc-400";

const Message = ({
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children?: React.ReactNode;
}) => (
	<div className="flex min-h-[calc(100dvh-64px)] flex-col items-center justify-center px-6 text-center">
		<div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-400">
			<FiAlertCircle size={26} />
		</div>

		<h1 className="text-xl font-semibold text-zinc-100">{title}</h1>

		<p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
			{description}
		</p>

		{children}
	</div>
);

const Field = ({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) => (
	<div className="min-w-0">
		<dt className={LABEL}>{label}</dt>

		<dd className="mt-2 text-sm wrap-break-word text-zinc-200">{children}</dd>
	</div>
);

const ResolutionPage = ({ marketPda }: Props) => {
	const { data, isLoading, error, refetch } =
		api.resolution.getDetails.useQuery(
			{ marketPda },
			{
				retry: (failureCount, error) =>
					error.data?.code !== "NOT_FOUND" &&
					error.data?.code !== "BAD_REQUEST" &&
					failureCount < 2,
			},
		);

	if (isLoading) {
		return (
			<div
				aria-busy="true"
				className="mx-auto w-full max-w-7xl animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-8"
			>
				<div className="h-4 w-32 rounded-md bg-zinc-800" />

				<div className="h-20 rounded-xl bg-zinc-900" />

				<div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
					<div className="space-y-6">
						<div className="h-80 rounded-2xl bg-zinc-900" />

						<div className="h-96 rounded-2xl bg-zinc-900" />
					</div>

					<div className="h-125 rounded-2xl bg-zinc-900" />
				</div>
			</div>
		);
	}

	if (error?.data?.code === "BAD_REQUEST") {
		return (
			<Message
				description="This is not a valid market address. Check the link and try again."
				title="Invalid market address"
			/>
		);
	}

	if (error?.data?.code === "NOT_FOUND") {
		return (
			<Message
				description="No Clutch market exists for this address."
				title="Market not found"
			/>
		);
	}

	if (error || !data) {
		return (
			<Message
				description="Resolution information is currently unavailable."
				title="Unable to load resolution details"
			>
				<button
					className="mt-5 cursor-pointer rounded-lg border border-zinc-700 px-5 py-2 text-sm transition hover:bg-zinc-800"
					onClick={() => void refetch()}
					type="button"
				>
					Try again
				</button>
			</Message>
		);
	}

	const {
		stage,
		market,
		recommendation,
		approval,
		settlement,
		evidence,
		checkpoint,
	} = data;

	const config = STAGE_CONFIG[stage];

	const isApproved = approval?.status === "approved";

	const headlineOutcome =
		stage === "settled"
			? (settlement?.outcome?.toUpperCase() ?? null)
			: stage === "approved"
				? (approval?.outcome ?? null)
				: stage === "recommended"
					? (recommendation?.outcome ?? null)
					: null;

	const authority =
		approval?.approvedBy === "SYSTEM"
			? "System"
			: approval?.approvedBy === "MANUAL_REVIEWER"
				? "Manual reviewer"
				: "Not approved";

	const timestamp = settlement
		? {
				label: "Settled at",
				value: settlement.resolvedAt,
			}
		: isApproved
			? {
					label: "Approved at",
					value: approval.approvedAt,
				}
			: recommendation
				? {
						label: "AI analysis generated",
						value: recommendation.createdAt,
					}
				: {
						label: "Resolved at",
						value: null,
					};

	const steps: {
		title: string;
		value: string;
		detail: string;
		state: TStepState;
	}[] = [
		{
			title: "AI Analysis",
			value: !recommendation
				? "Pending"
				: recommendation.outcome === "NEEDS_REVIEW"
					? "Needs review"
					: `Recommended ${recommendation.outcome}`,
			detail: recommendation ? formatDate(recommendation.createdAt) : "",
			state: !recommendation
				? "pending"
				: recommendation.outcome === "NEEDS_REVIEW"
					? "attention"
					: "done",
		},
		{
			title: "Approval",
			value: isApproved
				? `Approved ${approval.outcome ?? ""}`.trim()
				: approval?.status === "rejected"
					? "Rejected"
					: "Pending",
			detail: isApproved ? formatDate(approval.approvedAt) : "",
			state: isApproved
				? "done"
				: approval?.status === "rejected"
					? "failed"
					: "pending",
		},
		{
			title: "On-chain Settlement",
			value: settlement
				? `Settled ${(settlement.outcome ?? "").toUpperCase()}`.trim()
				: "Pending",
			detail: settlement ? formatDate(settlement.resolvedAt) : "",
			state: settlement ? "done" : "pending",
		},
	];

	const frameCount = evidence.observations.reduce(
		(total, observation) => total + observation.frameRefs.length,
		0,
	);

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 text-zinc-100 sm:px-6 sm:py-8 lg:px-8">
			{/* Header */}
			<header className="flex flex-col gap-5">
				<Link
					className="flex w-fit items-center gap-2 text-sm text-zinc-400 transition hover:text-zinc-100"
					href={`/markets/${market.marketPda}`}
				>
					<FiArrowLeft size={16} />
					Back to market
				</Link>

				<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div className="min-w-0">
						<p className="flex items-center gap-2 text-xs font-semibold tracking-widest text-emerald-400">
							<FiShield size={15} />
							MARKET RESOLUTION
						</p>

						<h1 className="mt-3 text-2xl leading-snug font-semibold tracking-tight sm:text-3xl">
							{formatMarketQuestion(market.question)}
						</h1>

						<div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500">
							<span className="flex items-center gap-1.5">
								<FiClock size={13} />
								Created {formatDate(market.createdAt)}
							</span>

							{checkpoint ? (
								<>
									<span>Trading closes {formatDate(market.expiresAt)}</span>
									<span>Checkpoint {formatDate(checkpoint.observeAt)}</span>
								</>
							) : (
								<span>
									{stage === "active" ? "Expires" : "Expired"}{" "}
									{formatDate(market.expiresAt)}
								</span>
							)}
						</div>
					</div>

					<div
						className={`flex w-fit shrink-0 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium ${config.className}`}
					>
						<span className="size-2 rounded-full bg-current" />

						{config.status}
					</div>
				</div>
			</header>

			{/* Main Layout */}
			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
				{/* Left Column */}
				<div className="flex min-w-0 flex-col gap-6">
					{/* Resolution Overview */}
					<section className={SECTION}>
						<div className="flex items-center gap-3">
							<div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
								<FiFileText size={20} />
							</div>

							<div>
								<h2 className="text-lg font-semibold">Resolution overview</h2>

								<p className="mt-0.5 text-xs text-zinc-500">
									How the market outcome was determined
								</p>
							</div>
						</div>

						{/* Evidence Metrics (legacy markets) */}
						{!checkpoint && (
							<div className="mt-6 grid grid-cols-2 gap-3">
								<div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
									<div className="flex items-center gap-2 text-zinc-400">
										<FiEye size={15} />

										<p className="text-xs">Referenced observations</p>
									</div>

									<p className="mt-3 text-3xl font-semibold tabular-nums">
										{evidence.observations.length}
									</p>

									<p className="mt-1 text-xs text-zinc-500">
										Of {evidence.referencedCount} referenced
									</p>
								</div>

								<div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
									<div className="flex items-center gap-2 text-zinc-400">
										<FiLayers size={15} />

										<p className="text-xs">Frame references</p>
									</div>

									<p className="mt-3 text-3xl font-semibold tabular-nums">
										{frameCount}
									</p>

									<p className="mt-1 text-xs text-zinc-500">
										Sampled livestream frames
									</p>
								</div>
							</div>
						)}

						{/* Resolution Reasoning */}
						<div className="mt-6 space-y-5">
							<div>
								<h3 className="text-sm font-semibold text-zinc-100">
									{stage === "settled" || stage === "approved"
										? "Why was this outcome selected?"
										: "AI recommendation reasoning"}
								</h3>

								<p className={`mt-3 ${PROSE}`}>
									{recommendation?.reasoning ??
										"No resolution record is available for this market yet."}
								</p>
							</div>

							{recommendation?.uncertainty && (
								<div className="rounded-xl border border-amber-500/10 bg-amber-500/5 p-4">
									<div className="flex items-center gap-2 text-sm font-medium text-amber-400">
										<FiAlertCircle size={16} />
										Uncertainty
									</div>

									<p className={`mt-2 ${PROSE}`}>
										{recommendation.uncertainty}
									</p>
								</div>
							)}

							{approval?.reason && (
								<div className="border-t border-zinc-800 pt-5">
									<h3 className="text-sm font-semibold">Approval reasoning</h3>

									<p className={`mt-3 ${PROSE}`}>{approval.reason}</p>
								</div>
							)}
						</div>

						{/* Resolution Rules */}
						<div className="mt-6 space-y-5 border-t border-zinc-800 pt-5">
							<Field label="Original resolution criteria">
								<p className={PROSE}>{market.resolutionCriteria}</p>
							</Field>

							<Field label="Resolution source">
								<p className="text-sm leading-relaxed wrap-break-word text-emerald-400">
									{market.resolutionSource}
								</p>
							</Field>
						</div>
					</section>

					{checkpoint && <CheckpointEvidence checkpoint={checkpoint} />}

					{/* Supporting Evidence (legacy markets) */}
					{!checkpoint && (
						<section className={SECTION}>
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div className="flex items-center gap-3">
									<div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
										<FiLayers size={20} />
									</div>

									<div>
										<h2 className="text-lg font-semibold">
											Supporting evidence
										</h2>

										<p className="mt-0.5 text-xs text-zinc-500">
											Observations referenced during resolution
										</p>
									</div>
								</div>

								<span className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300">
									{evidence.observations.length} observations
								</span>
							</div>

							{/* Evidence Limitation */}
							<div className="mt-5 flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
								<FiInfo className="mt-0.5 shrink-0 text-zinc-400" size={16} />

								<p className="text-xs leading-6 text-zinc-400">
									Resolution evidence is based on AI analysis of sampled
									livestream frames. Original images are not currently retained
									for independent visual verification.
								</p>
							</div>

							{evidence.unavailableCount > 0 && (
								<div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-300">
									<FiAlertCircle className="mt-0.5 shrink-0" size={16} />

									<p>
										{evidence.unavailableCount} referenced{" "}
										{evidence.unavailableCount === 1
											? "observation is"
											: "observations are"}{" "}
										unavailable and cannot be displayed.
									</p>
								</div>
							)}

							{evidence.referencedCount === 0 && (
								<div className="mt-5 rounded-xl border border-dashed border-zinc-800 p-8 text-center">
									<FiLayers className="mx-auto text-zinc-600" size={24} />

									<p className="mt-3 text-sm text-zinc-400">
										{recommendation
											? "The resolution record does not reference any supporting observations."
											: "No evidence is available because no resolution record exists."}
									</p>
								</div>
							)}

							{/* Expandable Observations */}
							<div className="mt-5 flex flex-col gap-3">
								{evidence.observations.map((observation, index) => (
									<details
										className="group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/50 transition hover:border-zinc-700"
										key={observation.id}
									>
										<summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
											<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300">
												<FiEye size={18} />
											</div>

											<div className="min-w-0 flex-1">
												<p className="text-sm font-medium text-zinc-100">
													Observation {String(index + 1).padStart(2, "0")}
												</p>

												<p className="mt-1 text-xs leading-relaxed text-zinc-500">
													{formatDate(
														observation.eventAt ?? observation.windowStart,
													)}
													{!observation.eventAt && " · Window start"}
													{" · "}
													{observation.frameRefs.length} frame references
												</p>

												<p className="mt-1 text-xs text-zinc-400">
													{OBSERVATION_STATUS_LABEL[observation.status]}
												</p>
											</div>

											<span
												className={`hidden shrink-0 text-xs font-semibold sm:inline ${outcomeClassName(
													observation.supportedOutcome,
												)}`}
											>
												{observation.supportedOutcome === "NONE"
													? "No outcome"
													: `Supports ${observation.supportedOutcome}`}
											</span>

											<FiChevronDown
												className="shrink-0 text-zinc-500 transition-transform group-open:rotate-180"
												size={17}
											/>
										</summary>

										<div className="space-y-5 border-t border-zinc-800 p-4 sm:p-5">
											<div className="flex flex-wrap items-center gap-2">
												<span className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
													{OBSERVATION_STATUS_LABEL[observation.status]}
												</span>

												<span
													className={`text-xs font-medium ${outcomeClassName(
														observation.supportedOutcome,
													)}`}
												>
													{observation.supportedOutcome === "NONE"
														? "Supports no outcome"
														: `Supports ${observation.supportedOutcome}`}
												</span>
											</div>

											<div>
												<p className={LABEL}>Evidence description</p>

												<p className={`mt-2 ${PROSE}`}>
													{observation.evidence}
												</p>
											</div>

											<div>
												<p className={LABEL}>AI reasoning</p>

												<p className={`mt-2 ${PROSE}`}>
													{observation.reasoning}
												</p>
											</div>

											<div>
												<p className={LABEL}>Uncertainty</p>

												<p className={`mt-2 ${PROSE}`}>
													{observation.uncertainty || "—"}
												</p>
											</div>

											<dl className="grid gap-4 rounded-xl bg-zinc-900/70 p-4 sm:grid-cols-2">
												<Field label="Event timestamp">
													{observation.eventAt
														? formatDate(observation.eventAt)
														: "Not recorded"}
												</Field>

												<Field label="Observation window">
													{formatDate(observation.windowStart)} →{" "}
													{formatDate(observation.windowEnd)}
												</Field>
											</dl>

											<div>
												<p className={LABEL}>
													Supporting frame references (
													{observation.frameRefs.length})
												</p>

												{observation.frameRefs.length > 0 ? (
													<div className="mt-3 grid gap-2 sm:grid-cols-2">
														{observation.frameRefs.map((frame) => (
															<div
																className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/60 p-3"
																key={`${frame.index}-${frame.capturedAt}`}
															>
																<div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-zinc-400">
																	<FiLayers size={15} />
																</div>

																<div className="min-w-0">
																	<p className="text-xs font-medium">
																		Frame #{frame.index}
																	</p>

																	<p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
																		{formatDate(frame.capturedAt)}
																	</p>
																</div>
															</div>
														))}
													</div>
												) : (
													<p className="mt-2 text-sm text-zinc-500">
														No frame references recorded.
													</p>
												)}

												{/* TODO: Render retained frame images after object storage integration. */}

												<p className="mt-3 text-xs text-zinc-500">
													Original frame images are not retained.
												</p>
											</div>
										</div>
									</details>
								))}
							</div>
						</section>
					)}
				</div>

				{/* Right Sidebar */}
				<aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-20 lg:self-start">
					<section className={SECTION}>
						<h2 className="text-sm font-semibold">Market settlement</h2>

						{/* Outcome */}
						<div className="mt-5 flex flex-col items-center rounded-xl border border-zinc-800 bg-zinc-950/60 px-4 py-7 text-center">
							<div
								className={`flex size-14 items-center justify-center rounded-full bg-zinc-800 ${
									headlineOutcome
										? outcomeClassName(headlineOutcome)
										: config.className
								}`}
							>
								<FiShield size={27} />
							</div>

							<p className="mt-4 text-xs font-medium tracking-wider text-zinc-500 uppercase">
								{config.outcomeLabel}
							</p>

							<p
								className={
									headlineOutcome
										? `mt-2 text-5xl font-bold tracking-tight ${outcomeClassName(
												headlineOutcome,
											)}`
										: `mt-2 text-2xl font-semibold ${config.className}`
								}
							>
								{headlineOutcome ?? config.fallback}
							</p>

							<p className="mt-3 text-xs leading-6 text-zinc-400">
								{config.description}
							</p>
						</div>

						{/* Settlement Progress */}
						<div className="mt-6">
							<h3 className={LABEL}>Resolution progress</h3>

							<ol className="mt-5">
								{steps.map((step, index) => {
									const style = STEP_STYLE[step.state];

									return (
										<li
											className="relative flex gap-3 pb-6 last:pb-0"
											key={step.title}
										>
											{index < steps.length - 1 && (
												<div className="absolute top-9 bottom-0 left-4.25 w-px bg-zinc-800" />
											)}

											<div
												className={`relative flex size-9 shrink-0 items-center justify-center rounded-full ${style.circle}`}
											>
												{style.icon}
											</div>

											<div className="min-w-0 pt-0.5">
												<p className="text-sm font-medium text-zinc-200">
													{step.title}
												</p>

												<p
													className={`mt-1 text-xs font-medium ${style.value}`}
												>
													{step.value}
												</p>

												{step.detail && (
													<p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
														{step.detail}
													</p>
												)}
											</div>
										</li>
									);
								})}
							</ol>
						</div>

						{/* Approval Details */}
						<div className="mt-6 border-t border-zinc-800 pt-5">
							<dl className="space-y-4">
								<div className="flex items-center justify-between gap-3">
									<dt className="text-xs text-zinc-500">Approved by</dt>

									<dd className="text-right text-xs font-medium">
										{authority}
									</dd>
								</div>

								<div className="flex items-center justify-between gap-3">
									<dt className="text-xs text-zinc-500">Approved outcome</dt>

									<dd
										className={`text-xs font-semibold ${outcomeClassName(
											approval?.outcome,
										)}`}
									>
										{isApproved ? (approval.outcome ?? "—") : "—"}
									</dd>
								</div>

								<div className="flex items-center justify-between gap-3">
									<dt className="text-xs text-zinc-500">Network</dt>

									<dd className="text-xs font-medium">Solana Devnet</dd>
								</div>

								<Field label={timestamp.label}>
									{formatDate(timestamp.value)}
								</Field>
							</dl>
						</div>

						{/* Blockchain Settlement */}
						<div className="mt-6 border-t border-zinc-800 pt-5">
							<div className="flex items-center gap-2">
								<FiShield className="text-zinc-400" size={16} />

								<h3 className="text-sm font-medium">On-chain settlement</h3>
							</div>

							{settlement ? (
								<div className="mt-4 space-y-3">
									<p className="flex items-center gap-2 text-xs text-emerald-400">
										<FiCheck size={14} />
										Settled on Solana
									</p>

									{settlement.signature ? (
										<>
											<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
												<p className={LABEL}>Transaction signature</p>

												<p className="mt-2 font-mono text-[11px] leading-5 break-all text-zinc-400">
													{settlement.signature}
												</p>
											</div>

											<a
												className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10"
												href={`https://explorer.solana.com/tx/${settlement.signature}?cluster=devnet`}
												rel="noopener noreferrer"
												target="_blank"
											>
												View on Solana Explorer
												<FiExternalLink size={14} />
											</a>
										</>
									) : (
										<p className="text-xs text-zinc-500">
											Transaction signature unavailable.
										</p>
									)}
								</div>
							) : (
								<p className="mt-3 text-xs leading-relaxed text-zinc-500">
									This market has not been settled on-chain.
								</p>
							)}
						</div>
					</section>
				</aside>
			</div>
		</div>
	);
};

export default ResolutionPage;
