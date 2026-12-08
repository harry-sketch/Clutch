import type { IVideoGap } from "@phix/shared";
import {
	bigint,
	boolean,
	doublePrecision,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	pgTableCreator,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";
import type { TAnalysis, TAssistantAnalysis } from "../agents/schemas";

export const createTable = pgTableCreator((name) => `web_${name}`);

export const platformEnum = pgEnum("platform", ["youtube", "twitch", "kick"]);

export const supportedOutcomeEnum = pgEnum("supported_outcome", [
	"YES",
	"NO",
	"NONE",
]);

export const approvedOutcomeEnum = pgEnum("approved_resolution_outcome", [
	"YES",
	"NO",
	"INVALID",
]);

export const resolutionOutcomeEnum = pgEnum("resolution_outcome", [
	"YES",
	"NO",
	"INVALID",
	"NEEDS_REVIEW",
]);

export const resolutionStatusEnum = pgEnum("resolution_status", [
	"pending",
	"approved",
	"rejected",
]);

export const marketStatusEnum = pgEnum("market_status", [
	"active",
	"expired",
	"resolved",
]);

export const marketOutcomeEnum = pgEnum("market_outcome", [
	"yes",
	"no",
	"invalid",
]);

export const marketTypeEnum = pgEnum("market_type", [
	"legacy",
	"visual_checkpoint",
	"viewer_count",
]);

export const marketFrameKindEnum = pgEnum("market_frame_kind", [
	"baseline",
	"checkpoint",
]);

export const marketFrameSourceEnum = pgEnum("market_frame_source", [
	"server",
	"extension",
]);

export const streamRoundStatusEnum = pgEnum("stream_round_status", [
	"creating",
	"open",
	"empty",
]);

export const sideEnum = pgEnum("side_enum", ["YES", "NO"]);

export const typeEnum = pgEnum("type_enum", ["BUY", "SELL"]);

export const streams = pgTable(
	"streams",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		platform: platformEnum("platform").notNull(),
		identifier: text("identifier").notNull(),
		title: text("title"),
		channelName: text("channel_name"),
		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("streams_platform_identifier_unique").on(
			table.platform,
			table.identifier,
		),
	],
);

export const chatMessages = pgTable(
	"chat_messages",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		streamId: uuid("stream_id")
			.notNull()
			.references(() => streams.id, {
				onDelete: "cascade",
			}),
		messageId: text("message_id").notNull(),
		author: text("author").notNull(),
		message: text("message").notNull(),
		timestamp: text("timestamp").notNull(),
		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("chat_stream_message_unique").on(table.streamId, table.messageId),
		index("chat_stream_created_at_idx").on(table.streamId, table.createdAt),
	],
);

export const markets = pgTable(
	"markets",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		streamId: uuid("stream_id")
			.notNull()
			.references(() => streams.id, {
				onDelete: "cascade",
			}),
		question: text("question").notNull(),
		onChainName: text("on_chain_name").notNull(),
		resolutionCriteria: text("resolution_criteria").notNull(),
		resolutionSource: text("resolution_source").notNull(),
		marketId: text("market_id").notNull(),
		marketPda: text("market_pda").notNull().unique(),
		signature: text("signature").notNull(),
		status: marketStatusEnum("status").notNull().default("active"),
		// Existing rows default to "legacy" and keep the original
		// "anything visible before the deadline" resolution flow.
		marketType: marketTypeEnum("market_type").notNull().default("legacy"),
		// Checkpoint markets: the single moment the market asks about.
		// Trading closes earlier, at `expiresAt` (on-chain endTs).
		observeAt: timestamp("observe_at", { withTimezone: true }),
		baselineViewers: integer("baseline_viewers"),
		targetViewers: integer("target_viewers"),
		observedViewers: integer("observed_viewers"),
		observedViewersAt: timestamp("observed_viewers_at", {
			withTimezone: true,
		}),
		// Automatic rounds (PHIX_AUTO_ROUNDS_ENABLED): the round that created
		// this market. Null for manual / chat-triggered markets.
		roundId: uuid("round_id").references(() => streamRounds.id, {
			onDelete: "set null",
		}),
		settlementSignature: text("settlement_signature"),
		outcome: marketOutcomeEnum("outcome"),
		expiresAt: timestamp("expires_at", {
			withTimezone: true,
		}).notNull(),
		resolvedAt: timestamp("resolved_at", {
			withTimezone: true,
		}),
		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),

		updatedAt: timestamp("updated_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("markets_stream_created_at_idx").on(table.streamId, table.createdAt),
		index("markets_status_expires_at_idx").on(table.status, table.expiresAt),
		index("markets_type_observe_at_idx").on(table.marketType, table.observeAt),
		index("markets_round_idx").on(table.roundId),
	],
);

/**
 * Automatic back-to-back checkpoint market rounds per stream. Round N+1 starts
 * at round N's checkpoint and reuses that checkpoint capture as its baseline.
 * The (stream, round number) uniqueness is the guard against creating the
 * same round twice (restarts, overlapping ticks or instances).
 */
export const streamRounds = pgTable(
	"stream_rounds",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		streamId: uuid("stream_id")
			.notNull()
			.references(() => streams.id, { onDelete: "cascade" }),
		roundNumber: integer("round_number").notNull(),
		status: streamRoundStatusEnum("status").notNull().default("creating"),
		// Slot start: the previous round's checkpoint when chained, else the
		// moment the round was started.
		startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
		// The previous round whose checkpoint capture is this round's baseline.
		chainedFromRoundId: uuid("chained_from_round_id"),
		baselineAt: timestamp("baseline_at", { withTimezone: true }),
		baselineViewers: integer("baseline_viewers"),
		// Latest checkpoint among the round's markets (they are aligned to the
		// same on-chain end time, so this is the round's single checkpoint).
		observeAt: timestamp("observe_at", { withTimezone: true }),
		visualAttempted: boolean("visual_attempted").notNull().default(false),
		visualMarketCount: integer("visual_market_count").notNull().default(0),
		viewerMarketCount: integer("viewer_market_count").notNull().default(0),
		note: text("note"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("stream_rounds_stream_round_unique").on(
			table.streamId,
			table.roundNumber,
		),
	],
);

/**
 * Frames captured for checkpoint markets: the baseline shown to the market
 * generator and the checkpoint frames used for resolution.
 *
 * TODO: move image bytes to object storage; Postgres keeps them for now
 * (a few ~50KB JPEGs per market).
 */
export const marketFrames = pgTable(
	"market_frames",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		marketId: uuid("market_id")
			.notNull()
			.references(() => markets.id, { onDelete: "cascade" }),
		kind: marketFrameKindEnum("kind").notNull(),
		source: marketFrameSourceEnum("source").notNull(),
		capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
		mimeType: text("mime_type").notNull(),
		imageBase64: text("image_base64").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("market_frames_market_kind_source_captured_unique").on(
			table.marketId,
			table.kind,
			table.source,
			table.capturedAt,
		),
		index("market_frames_market_kind_idx").on(table.marketId, table.kind),
	],
);

export const observationWindowStatusEnum = pgEnum("observation_window_status", [
	"processing",
	"analyzed",
	"failed",
]);

export const observationStatusEnum = pgEnum("observation_status", [
	"confirmed",
	"candidate",
	"not_observed",
	"not_assessable",
]);

export const observationWindows = pgTable(
	"observation_windows",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		streamId: uuid("stream_id")
			.notNull()
			.references(() => streams.id, { onDelete: "cascade" }),

		batchId: text("batch_id").notNull(),
		sessionId: text("session_id").notNull(),

		windowStart: timestamp("window_start", {
			withTimezone: true,
		}).notNull(),

		windowEnd: timestamp("window_end", {
			withTimezone: true,
		}).notNull(),

		expectedFrames: integer("expected_frames").notNull(),
		usableFrames: integer("usable_frames").notNull(),

		gaps: jsonb("gaps").$type<IVideoGap[]>().notNull(),

		status: observationWindowStatusEnum("status")
			.notNull()
			.default("processing"),

		model: text("model"),
		error: text("error"),

		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),

		updatedAt: timestamp("updated_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("observation_windows_stream_batch_unique").on(
			table.streamId,
			table.batchId,
		),
		index("observation_windows_stream_start_idx").on(
			table.streamId,
			table.windowStart,
		),
	],
);

export interface IFrameRef {
	index: number;
	capturedAt: string;
}

export const marketObservations = pgTable(
	"market_observations",
	{
		id: uuid("id").defaultRandom().primaryKey(),

		windowId: uuid("window_id")
			.notNull()
			.references(() => observationWindows.id, {
				onDelete: "cascade",
			}),

		supportedOutcome: supportedOutcomeEnum("supported_outcome")
			.default("NONE")
			.notNull(),

		marketId: uuid("market_id")
			.notNull()
			.references(() => markets.id, {
				onDelete: "cascade",
			}),

		status: observationStatusEnum("status").notNull(),

		eventAt: timestamp("event_at", {
			withTimezone: true,
		}),

		frameRefs: jsonb("frame_refs").$type<IFrameRef[]>().notNull(),

		evidence: text("evidence").notNull(),
		reasoning: text("reasoning").notNull(),
		uncertainty: text("uncertainty").notNull(),

		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		unique("market_observations_window_market_unique").on(
			table.windowId,
			table.marketId,
		),
		index("market_observations_market_idx").on(table.marketId),
	],
);

export const marketPriceHistory = pgTable(
	"market_price_history",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		yesPrice: doublePrecision("yes_price").notNull(),
		noPrice: doublePrecision("no_price").notNull(),
		recordedAt: timestamp("recorded_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
		marketId: uuid("market_id")
			.notNull()
			.references(() => markets.id, {
				onDelete: "cascade",
			}),
	},
	(table) => [
		unique("market_price_history_market_recorded_idx").on(
			table.marketId,
			table.recordedAt,
		),
	],
);

export const streamInsights = createTable("stream_insights", {
	id: uuid("id").defaultRandom().primaryKey(),
	streamId: uuid("stream_id")
		.notNull()
		.unique()
		.references(() => streams.id, { onDelete: "cascade" }),
	analysis: jsonb("analysis").$type<TAnalysis>().notNull(),
	createdAt: timestamp("created_at", {
		withTimezone: true,
	})
		.defaultNow()
		.notNull(),
	updatedAt: timestamp("updated_at", {
		withTimezone: true,
	})
		.defaultNow()
		.notNull(),
});

export const trades = createTable(
	"trades",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		marketId: uuid("market_id")
			.notNull()
			.references(() => markets.id, { onDelete: "cascade" }),
		walletAddress: text("wallet_address").notNull(),
		signature: text("signature").unique().notNull(),
		side: sideEnum("side").notNull(),
		type: typeEnum("type").notNull(),
		amountIn: bigint("amount_in", { mode: "bigint" }).notNull(),
		amountOut: bigint("amount_out", { mode: "bigint" }).notNull(),
		fee: bigint("fee", { mode: "bigint" }).notNull(),

		executedAt: timestamp("executed_at", {
			withTimezone: true,
		}).notNull(),

		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("trades_wallet_executed_at_idx").on(
			table.walletAddress,
			table.executedAt,
		),
		index("trades_wallet_market_idx").on(table.walletAddress, table.marketId),
	],
);

export const marketResolutions = pgTable("market_resolutions", {
	id: uuid("id").defaultRandom().primaryKey(),
	marketId: uuid("market_id")
		.notNull()
		.unique()
		.references(() => markets.id, { onDelete: "cascade" }),
	outcome: resolutionOutcomeEnum("outcome").notNull(),
	approvedOutcome: approvedOutcomeEnum("approved_outcome"),
	approvalReason: text("approval_reason"),
	reasoning: text("reasoning").notNull(),
	evidenceIds: jsonb("evidence_ids").$type<string[]>().notNull(),
	uncertainty: text("uncertainty").notNull(),
	status: resolutionStatusEnum("status").default("pending").notNull(),
	approvedBy: text("approved_by"),
	approvedAt: timestamp("approved_at", {
		withTimezone: true,
	}),
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
});

export const marketAssistantAnalyses = pgTable("market_assistant_analyses", {
	id: uuid("id").defaultRandom().primaryKey(),
	marketId: uuid("market_id")
		.notNull()
		.unique()
		.references(() => markets.id, { onDelete: "cascade" }),
	analysis: jsonb("analysis").$type<TAssistantAnalysis>().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
});

export const claims = pgTable(
	"claims",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		marketId: uuid("market_id")
			.notNull()
			.references(() => markets.id),
		walletAddress: text("wallet_address").notNull(),
		signature: text("signature").notNull().unique(),
		side: text("side", {
			enum: ["YES", "NO"],
		}).notNull(),
		amountClaimed: bigint("amount_claimed", {
			mode: "bigint",
		}).notNull(),
		winningTokensBurned: bigint("winning_tokens_burned", {
			mode: "bigint",
		}).notNull(),
		executedAt: timestamp("executed_at", {
			withTimezone: true,
		}).notNull(),
		createdAt: timestamp("created_at", {
			withTimezone: true,
		})
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("claims_wallet_address_idx").on(table.walletAddress),

		index("claims_wallet_market_idx").on(table.walletAddress, table.marketId),
	],
);

/**
 * "Start markets" requests from the website (no extension). Each row is an
 * interest signal for automatic rounds (PHIX_AUTO_ROUNDS_ENABLED), and rows
 * that started a round drive the per-user cooldown.
 */
export const streamStarts = createTable(
	"stream_starts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		streamId: uuid("stream_id")
			.notNull()
			.references(() => streams.id, { onDelete: "cascade" }),
		// Privy user id of the signed-in user who pressed "Start markets".
		userId: text("user_id").notNull(),
		// True when the request started a round (false: it only renewed interest).
		startedRound: boolean("started_round").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		index("web_stream_starts_stream_created_idx").on(
			table.streamId,
			table.createdAt,
		),
		index("web_stream_starts_user_created_idx").on(
			table.userId,
			table.createdAt,
		),
	],
);
