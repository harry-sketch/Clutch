CREATE TYPE "public"."market_frame_kind" AS ENUM('baseline', 'checkpoint');--> statement-breakpoint
CREATE TYPE "public"."market_frame_source" AS ENUM('server', 'extension');--> statement-breakpoint
CREATE TYPE "public"."market_type" AS ENUM('legacy', 'visual_checkpoint', 'viewer_count');--> statement-breakpoint
CREATE TABLE "market_frames" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" uuid NOT NULL,
	"kind" "market_frame_kind" NOT NULL,
	"source" "market_frame_source" NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"mime_type" text NOT NULL,
	"image_base64" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "market_frames_market_kind_source_captured_unique" UNIQUE("market_id","kind","source","captured_at")
);
--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "market_type" "market_type" DEFAULT 'legacy' NOT NULL;--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "observe_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "baseline_viewers" integer;--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "target_viewers" integer;--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "observed_viewers" integer;--> statement-breakpoint
ALTER TABLE "markets" ADD COLUMN "observed_viewers_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "market_frames" ADD CONSTRAINT "market_frames_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "market_frames_market_kind_idx" ON "market_frames" USING btree ("market_id","kind");--> statement-breakpoint
CREATE INDEX "markets_type_observe_at_idx" ON "markets" USING btree ("market_type","observe_at");