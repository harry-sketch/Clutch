CREATE TYPE "public"."approved_resolution_outcome" AS ENUM('YES', 'NO', 'INVALID');--> statement-breakpoint
ALTER TABLE "market_resolutions" ADD COLUMN "approved_outcome" "approved_resolution_outcome";--> statement-breakpoint
ALTER TABLE "market_resolutions" ADD COLUMN "approval_reason" text;--> statement-breakpoint
ALTER TABLE "market_resolutions" ADD COLUMN "approved_by" text;--> statement-breakpoint
ALTER TABLE "market_resolutions" ADD COLUMN "approved_at" timestamp with time zone;