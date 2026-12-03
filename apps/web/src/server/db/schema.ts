import { index, pgEnum, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { pgTable, pgTableCreator, unique } from "drizzle-orm/pg-core";

export const createTable = pgTableCreator((name) => `web_${name}`);

export const platformEnum = pgEnum("platform", ["youtube", "twitch", "kick"]);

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
