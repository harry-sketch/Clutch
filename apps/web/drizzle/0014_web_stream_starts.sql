CREATE TABLE "web_stream_starts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stream_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"started_round" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "web_stream_starts" ADD CONSTRAINT "web_stream_starts_stream_id_streams_id_fk" FOREIGN KEY ("stream_id") REFERENCES "public"."streams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "web_stream_starts_stream_created_idx" ON "web_stream_starts" USING btree ("stream_id","created_at");--> statement-breakpoint
CREATE INDEX "web_stream_starts_user_created_idx" ON "web_stream_starts" USING btree ("user_id","created_at");