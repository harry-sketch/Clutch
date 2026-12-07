CREATE TABLE "claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" uuid NOT NULL,
	"wallet_address" text NOT NULL,
	"signature" text NOT NULL,
	"side" text NOT NULL,
	"amount_claimed" bigint NOT NULL,
	"winning_tokens_burned" bigint NOT NULL,
	"executed_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "claims_signature_unique" UNIQUE("signature")
);
--> statement-breakpoint
ALTER TABLE "claims" ADD CONSTRAINT "claims_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "claims_wallet_address_idx" ON "claims" USING btree ("wallet_address");--> statement-breakpoint
CREATE INDEX "claims_wallet_market_idx" ON "claims" USING btree ("wallet_address","market_id");