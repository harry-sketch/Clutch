CREATE TABLE "market_price_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"yes_price" double precision NOT NULL,
	"no_price" double precision NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"market_id" uuid NOT NULL,
	CONSTRAINT "market_price_history_market_recorded_idx" UNIQUE("market_id","recorded_at")
);
--> statement-breakpoint
ALTER TABLE "market_price_history" ADD CONSTRAINT "market_price_history_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;