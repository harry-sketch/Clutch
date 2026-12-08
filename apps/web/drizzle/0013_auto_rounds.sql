CREATE TYPE "public"."stream_round_status" AS ENUM('creating', 'open', 'empty');--> statement-breakpoint
CREATE TABLE "stream_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"round_number" integer NOT NULL,
	"status" "stream_round_status" DEFAULT 'creating' NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"chained_from_round_id" uuid,
	"baseline_at" timestamp with time zone,
	"baseline_viewers" integer,
	"observe_at" timestamp with time zone,
	"visual_attempted" boolean DEFAULT false NOT NULL,
	"visual_market_count" integer DEFAULT 0 NOT NULL,
	"viewer_market_count" integer DEFAULT 0 NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stream_rounds_stream_round_unique" UNIQUE("stream_id","round_number")
);
--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "round_id" uuid;--> statement-breakpoint
ALTER TABLE "stream_rounds" ADD CONSTRAINT "stream_rounds_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "markets" ADD CONSTRAINT "markets_round_id_stream_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."stream_rounds"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "markets_round_idx" ON "markets" USING btree ("round_id");