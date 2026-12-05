CREATE TYPE "public"."observation_status" AS ENUM('confirmed', 'candidate', 'not_observed', 'not_assessable');--> statement-breakpoint
CREATE TYPE "public"."observation_window_status" AS ENUM('processing', 'analyzed', 'failed');--> statement-breakpoint
CREATE TABLE "market_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"window_id" uuid NOT NULL,
	"market_id" uuid NOT NULL,
	"status" "observation_status" NOT NULL,
	"event_at" timestamp with time zone,
	"frame_refs" jsonb NOT NULL,
	"evidence" text NOT NULL,
	"reasoning" text NOT NULL,
	"uncertainty" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "market_observations_window_market_unique" UNIQUE("window_id","market_id")
);
--> statement-breakpoint
CREATE TABLE "observation_windows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"batch_id" text NOT NULL,
	"session_id" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"window_end" timestamp with time zone NOT NULL,
	"expected_frames" integer NOT NULL,
	"usable_frames" integer NOT NULL,
	"gaps" jsonb NOT NULL,
	"status" "observation_window_status" DEFAULT 'processing' NOT NULL,
	"model" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "observation_windows_stream_batch_unique" UNIQUE("stream_id","batch_id")
);
--> statement-breakpoint
ALTER TABLE "market_observations" ADD CONSTRAINT "market_observations_window_id_observation_windows_id_fk" FOREIGN KEY ("window_id") REFERENCES "public"."observation_windows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_observations" ADD CONSTRAINT "market_observations_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observation_windows" ADD CONSTRAINT "observation_windows_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "market_observations_market_idx" ON "market_observations" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "observation_windows_stream_start_idx" ON "observation_windows" USING btree ("stream_id","window_start");