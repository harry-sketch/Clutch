CREATE TYPE "public"."market_outcome" AS ENUM('yes', 'no', 'invalid');--> statement-breakpoint
CREATE TYPE "public"."market_status" AS ENUM('active', 'expired', 'resolved');--> statement-breakpoint
CREATE TABLE "markets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"question" text NOT NULL,
	"on_chain_name" text NOT NULL,
	"resolution_criteria" text NOT NULL,
	"resolution_source" text NOT NULL,
	"market_id" text NOT NULL,
	"market_pda" text NOT NULL,
	"signature" text NOT NULL,
	"status" "market_status" DEFAULT 'active' NOT NULL,
	"outcome" "market_outcome",
	"expires_at" timestamp with time zone NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "markets_market_pda_unique" UNIQUE("market_pda")
);
--> statement-breakpoint
ALTER TABLE "markets" ADD CONSTRAINT "markets_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "markets_stream_created_at_idx" ON "markets" USING btree ("stream_id","created_at");--> statement-breakpoint
CREATE INDEX "markets_status_expires_at_idx" ON "markets" USING btree ("status","expires_at");