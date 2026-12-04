import {
  index,
  pgEnum,
  pgTable,
  pgTableCreator,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const createTable = pgTableCreator((name) => `web_${name}`);

export const platformEnum = pgEnum("platform", ["youtube", "twitch", "kick"]);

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
  ],
);
