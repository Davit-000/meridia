CREATE TYPE "public"."request_outcome" AS ENUM('approved', 'refused', 'withdrawn', 'failed');--> statement-breakpoint
CREATE TABLE "approval_request" (
	"id" text PRIMARY KEY NOT NULL,
	"visitor_id" text NOT NULL,
	"secret_hash" text NOT NULL,
	"items" jsonb NOT NULL,
	"price_usd" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"opened_at" timestamp with time zone,
	"outcome" "request_outcome",
	"decided_by" text,
	"problem" text,
	"reservation_id" text,
	CONSTRAINT "approval_request_secret_hash_unique" UNIQUE("secret_hash")
);
--> statement-breakpoint
ALTER TABLE "approval_request" ADD CONSTRAINT "approval_request_reservation_id_reservation_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservation"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "approval_request_visitor_idx" ON "approval_request" USING btree ("visitor_id");