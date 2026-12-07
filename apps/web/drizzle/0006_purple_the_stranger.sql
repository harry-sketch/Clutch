CREATE TYPE "public"."resolution_outcome" AS ENUM('YES', 'NO', 'INVALID', 'NEEDS_REVIEW');--> statement-breakpoint
CREATE TYPE "public"."resolution_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "market_resolutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" uuid NOT NULL,
	"outcome" "resolution_outcome" NOT NULL,
	"reasoning" text NOT NULL,
	"evidence_ids" jsonb NOT NULL,
	"uncertainty" text NOT NULL,
	"status" "resolution_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "market_resolutions_market_id_unique" UNIQUE("market_id")
);
--> statement-breakpoint
ALTER TABLE "web_trades" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "market_resolutions" ADD CONSTRAINT "market_resolutions_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;