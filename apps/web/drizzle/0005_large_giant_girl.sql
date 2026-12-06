CREATE TYPE "public"."side_enum" AS ENUM('YES', 'NO');--> statement-breakpoint
CREATE TYPE "public"."type_enum" AS ENUM('BUY', 'SELL');--> statement-breakpoint
CREATE TABLE "web_trades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" uuid NOT NULL,
	"wallet_address" text NOT NULL,
	"signature" text NOT NULL,
	"side" "side_enum" NOT NULL,
	"type" "type_enum" NOT NULL,
	"amount_in" bigint NOT NULL,
	"amount_out" bigint NOT NULL,
	"fee" bigint NOT NULL,
	"executed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "web_trades_signature_unique" UNIQUE("signature")
);
--> statement-breakpoint
ALTER TABLE "web_trades" ADD CONSTRAINT "web_trades_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "trades_wallet_executed_at_idx" ON "web_trades" USING btree ("wallet_address","executed_at");--> statement-breakpoint
CREATE INDEX "trades_wallet_market_idx" ON "web_trades" USING btree ("wallet_address","market_id");