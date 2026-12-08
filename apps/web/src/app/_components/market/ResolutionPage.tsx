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
		className: "text-yes-ink",
		outcomeLabel: "Final outcome",
		fallback: "—",
		description: "This outcome has been approved and settled on Solana.",
	},
	approved: {
		status: "Awaiting settlement",
		className: "text-accent",
		outcomeLabel: "Approved outcome",
		fallback: "—",
		description:
			"The outcome has been approved but is not yet settled on-chain.",
	},
	recommended: {
		status: "Pending approval",
		className: "text-accent",
		outcomeLabel: "AI recommendation",
		fallback: "—",
		description: "This recommendation is not final and may change.",
	},
	needs_review: {
		status: "Needs review",
		className: "text-accent",
		outcomeLabel: "Market outcome",
		fallback: "Needs review",
		description:
			"The available evidence was insufficient to determine an outcome.",
	},
	rejected: {
		status: "Recommendation rejected",
		className: "text-live-ink",
		outcomeLabel: "Market outcome",
		fallback: "Rejected",
		description:
			"The AI recommendation was rejected. No outcome has been finalized.",
	},
	awaiting_resolution: {
		status: "Awaiting resolution",
		className: "text-accent",
		outcomeLabel: "Market outcome",
		fallback: "Pending",
		description: "The market has expired and is awaiting resolution.",
	},
	active: {
		status: "Active market",
		className: "text-yes-ink",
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
		circle: "bg-yes/10 text-yes-ink",
		value: "text-yes-ink",
	},
	attention: {
		icon: <FiAlertCircle size={16} />,
		circle: "bg-accent/10 text-accent",
		value: "text-accent",
	},
	failed: {
		icon: <FiX size={16} />,
		circle: "bg-live/10 text-live-ink",
		value: "text-live-ink",
	},
	pending: {
		icon: <FiClock size={16} />,
		circle: "bg-line text-muted",
		value: "text-muted",
	},
};

const SECTION = "min-w-0 bg-surface p-5 sm:p-6";

const LABEL = "text-xs font-bold uppercase tracking-[0.14em] text-muted";

const PROSE = "break-words whitespace-pre-wrap text-sm leading-7 text-soft";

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
		? "text-yes-ink"
		: outcome === "NO"
			? "text-no-ink"
			: "text-muted";

const Message = ({
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children?: React.ReactNode;
}) => (
	<div className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-6 text-center">
		<div className="bg-surface text-muted mb-5 flex size-14 items-center justify-center">
			<FiAlertCircle size={26} />
		</div>

		<h1 className="font-display text-2xl leading-tight text-white uppercase">
			{title}
		</h1>

		<p className="text-muted mt-2 max-w-sm text-sm leading-relaxed">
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

		<dd className="mt-2 text-sm wrap-break-word text-white">{children}</dd>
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
				<div className="bg-line h-4 w-32" />

				<div className="bg-surface h-20" />

				<div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
					<div className="space-y-6">
						<div className="bg-surface h-80" />

						<div className="bg-surface h-96" />
					</div>

					<div className="bg-surface h-125" />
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
					className="border-line-strong hover:bg-line hover:border-accent mt-5 inline-flex min-h-11 cursor-pointer items-center justify-center border px-5 py-2 text-sm font-bold tracking-wider uppercase transition"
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
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 text-white sm:px-6 sm:py-8 lg:px-8">
			{/* Header */}
			<header className="flex flex-col gap-5">
				<Link
					className="text-muted hover:text-accent flex min-h-11 w-fit items-center gap-2 text-sm font-bold tracking-[0.12em] uppercase transition"
					href={`/markets/${market.marketPda}`}
				>
					<FiArrowLeft size={16} />
					Back to market
				</Link>

				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<div className="min-w-0 flex-1">
						<p className="bg-live flex w-fit items-center gap-2 px-2.5 py-1 text-xs font-bold tracking-[0.14em] text-white">
							<FiShield size={15} />
							MARKET RESOLUTION
						</p>

						<h1 className="font-display text-page bg-white px-3.5 py-3 text-2xl leading-tight uppercase sm:px-5 sm:py-4 sm:text-4xl">
							{formatMarketQuestion(market.question)}
						</h1>

						<div className="text-muted mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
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
						className={`bg-surface flex min-h-11 w-fit shrink-0 items-center gap-2 px-4 text-sm font-bold tracking-[0.14em] uppercase ${config.className}`}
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
							<div className="bg-accent text-page flex size-10 shrink-0 items-center justify-center">
								<FiFileText size={20} />
							</div>

							<div>
								<h2 className="font-display text-2xl leading-tight uppercase">
									Resolution overview
								</h2>

								<p className="text-muted mt-0.5 text-xs">
									How the market outcome was determined
								</p>
							</div>
						</div>

						{/* Evidence Metrics (legacy markets) */}
						{!checkpoint && (
							<div className="mt-6 grid grid-cols-2 gap-3">
								<div className="bg-page p-4">
									<div className="text-muted flex items-center gap-2">
										<FiEye size={15} />

										<p className="text-xs">Referenced observations</p>
									</div>

									<p className="font-display mt-3 text-4xl uppercase tabular-nums">
										{evidence.observations.length}
									</p>

									<p className="text-muted mt-1 text-xs">
										Of {evidence.referencedCount} referenced
									</p>
								</div>

								<div className="bg-page p-4">
									<div className="text-muted flex items-center gap-2">
										<FiLayers size={15} />

										<p className="text-xs">Frame references</p>
									</div>

									<p className="font-display mt-3 text-4xl uppercase tabular-nums">
										{frameCount}
									</p>

									<p className="text-muted mt-1 text-xs">
										Sampled livestream frames
									</p>
								</div>
							</div>
						)}

						{/* Resolution Reasoning */}
						<div className="mt-6 space-y-5">
							<div>
								<h3 className="font-display text-xl leading-tight text-white uppercase">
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
								<div className="border-accent bg-accent/10 border-l-4 p-4">
									<div className="text-accent flex items-center gap-2 text-sm font-medium">
										<FiAlertCircle size={16} />
										Uncertainty
									</div>

									<p className={`mt-2 ${PROSE}`}>
										{recommendation.uncertainty}
									</p>
								</div>
							)}

							{approval?.reason && (
								<div className="border-line border-t pt-5">
									<h3 className="text-sm font-bold tracking-[0.14em] uppercase">
										Approval reasoning
									</h3>

									<p className={`mt-3 ${PROSE}`}>{approval.reason}</p>
								</div>
							)}
						</div>

						{/* Resolution Rules */}
						<div className="border-line mt-6 space-y-5 border-t pt-5">
							<Field label="Original resolution criteria">
								<p className={PROSE}>{market.resolutionCriteria}</p>
							</Field>

							<Field label="Resolution source">
								<p className="text-yes-ink text-sm leading-relaxed wrap-break-word">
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
									<div className="bg-accent text-page flex size-10 shrink-0 items-center justify-center">
										<FiLayers size={20} />
									</div>

									<div>
										<h2 className="font-display text-2xl leading-tight uppercase">
											Supporting evidence
										</h2>

										<p className="text-muted mt-0.5 text-xs">
											Observations referenced during resolution
										</p>
									</div>
								</div>

								<span className="bg-line text-soft px-3 py-1.5 text-xs">
									{evidence.observations.length} observations
								</span>
							</div>

							{/* Evidence Limitation */}
							<div className="bg-page mt-5 flex items-start gap-3 p-4">
								<FiInfo className="text-muted mt-0.5 shrink-0" size={16} />

								<p className="text-muted text-xs leading-6">
									Resolution evidence is based on AI analysis of sampled
									livestream frames. Original images are not currently retained
									for independent visual verification.
								</p>
							</div>

							{evidence.unavailableCount > 0 && (
								<div className="bg-accent/10 text-accent mt-4 flex items-start gap-2 p-4 text-sm">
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
								<div className="border-line mt-5 border border-dashed p-8 text-center">
									<FiLayers className="text-muted mx-auto" size={24} />

									<p className="text-muted mt-3 text-sm">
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
										className="group bg-page hover:bg-surface-2 overflow-hidden transition"
										key={observation.id}
									>
										<summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
											<div className="bg-line text-soft flex size-10 shrink-0 items-center justify-center">
												<FiEye size={18} />
											</div>

											<div className="min-w-0 flex-1">
												<p className="text-sm font-medium text-white">
													Observation {String(index + 1).padStart(2, "0")}
												</p>

												<p className="text-muted mt-1 text-xs leading-relaxed">
													{formatDate(
														observation.eventAt ?? observation.windowStart,
													)}
													{!observation.eventAt && " · Window start"}
													{" · "}
													{observation.frameRefs.length} frame references
												</p>

												<p className="text-muted mt-1 text-xs">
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
												className="text-muted shrink-0 transition-transform group-open:rotate-180"
												size={17}
											/>
										</summary>

										<div className="border-line space-y-5 border-t p-4 sm:p-5">
											<div className="flex flex-wrap items-center gap-2">
												<span className="bg-line text-soft px-2 py-1 text-xs">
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

											<dl className="bg-surface grid gap-4 p-4 sm:grid-cols-2">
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
																className="bg-surface flex items-center gap-3 p-3"
																key={`${frame.index}-${frame.capturedAt}`}
															>
																<div className="bg-line text-muted flex size-8 shrink-0 items-center justify-center">
																	<FiLayers size={15} />
																</div>

																<div className="min-w-0">
																	<p className="text-xs font-medium">
																		Frame #{frame.index}
																	</p>

																	<p className="text-muted mt-1 text-[11px] leading-relaxed">
																		{formatDate(frame.capturedAt)}
																	</p>
																</div>
															</div>
														))}
													</div>
												) : (
													<p className="text-muted mt-2 text-sm">
														No frame references recorded.
													</p>
												)}

												{/* TODO: Render retained frame images after object storage integration. */}

												<p className="text-muted mt-3 text-xs">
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
						<h2 className="text-sm font-bold tracking-[0.14em] uppercase">
							Market settlement
						</h2>

						{/* Outcome */}
						<div className="bg-page mt-5 flex flex-col items-center px-4 py-7 text-center">
							<div
								className={`bg-line flex size-14 items-center justify-center ${
									headlineOutcome
										? outcomeClassName(headlineOutcome)
										: config.className
								}`}
							>
								<FiShield size={27} />
							</div>

							<p className="text-muted mt-4 text-xs font-medium tracking-wider uppercase">
								{config.outcomeLabel}
							</p>

							<p
								className={
									headlineOutcome
										? `font-display mt-2 text-6xl uppercase ${outcomeClassName(
												headlineOutcome,
											)}`
										: `font-display mt-2 text-3xl uppercase ${config.className}`
								}
							>
								{headlineOutcome ?? config.fallback}
							</p>

							<p className="text-muted mt-3 text-xs leading-6">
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
												<div className="bg-line absolute top-9 bottom-0 left-4.25 w-px" />
											)}

											<div
												className={`relative flex size-9 shrink-0 items-center justify-center ${style.circle}`}
											>
												{style.icon}
											</div>

											<div className="min-w-0 pt-0.5">
												<p className="text-sm font-medium text-white">
													{step.title}
												</p>

												<p
													className={`mt-1 text-xs font-medium ${style.value}`}
												>
													{step.value}
												</p>

												{step.detail && (
													<p className="text-muted mt-1 text-[11px] leading-relaxed">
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
						<div className="border-line mt-6 border-t pt-5">
							<dl className="space-y-4">
								<div className="flex items-center justify-between gap-3">
									<dt className="text-muted text-xs">Approved by</dt>

									<dd className="text-right text-xs font-medium">
										{authority}
									</dd>
								</div>

								<div className="flex items-center justify-between gap-3">
									<dt className="text-muted text-xs">Approved outcome</dt>

									<dd
										className={`text-xs font-semibold ${outcomeClassName(
											approval?.outcome,
										)}`}
									>
										{isApproved ? (approval.outcome ?? "—") : "—"}
									</dd>
								</div>

								<div className="flex items-center justify-between gap-3">
									<dt className="text-muted text-xs">Network</dt>

									<dd className="text-xs font-medium">Solana Devnet</dd>
								</div>

								<Field label={timestamp.label}>
									{formatDate(timestamp.value)}
								</Field>
							</dl>
						</div>

						{/* Blockchain Settlement */}
						<div className="border-line mt-6 border-t pt-5">
							<div className="flex items-center gap-2">
								<FiShield className="text-muted" size={16} />

								<h3 className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
									On-chain settlement
								</h3>
							</div>

							{settlement ? (
								<div className="mt-4 space-y-3">
									<p className="text-yes-ink flex items-center gap-2 text-xs">
										<FiCheck size={14} />
										Settled on Solana
									</p>

									{settlement.signature ? (
										<>
											<div className="bg-page p-3">
												<p className={LABEL}>Transaction signature</p>

												<p className="text-muted mt-2 font-mono text-[11px] leading-5 break-all">
													{settlement.signature}
												</p>
											</div>

											<a
												className="bg-accent text-page flex min-h-11 w-full items-center justify-center gap-2 px-4 text-sm font-bold tracking-[0.12em] uppercase transition hover:bg-white"
												href={`https://explorer.solana.com/tx/${settlement.signature}?cluster=devnet`}
												rel="noopener noreferrer"
												target="_blank"
											>
												View on Solana Explorer
												<FiExternalLink size={14} />
											</a>
										</>
									) : (
										<p className="text-muted text-xs">
											Transaction signature unavailable.
										</p>
									)}
								</div>
							) : (
								<p className="text-muted mt-3 text-xs leading-relaxed">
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
