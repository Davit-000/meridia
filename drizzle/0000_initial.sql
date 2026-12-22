CREATE TYPE "public"."challenge_kind" AS ENUM('register', 'authenticate');--> statement-breakpoint
CREATE TABLE "approval_challenge" (
	"id" text PRIMARY KEY NOT NULL,
	"visitor_id" text NOT NULL,
	"kind" "challenge_kind" NOT NULL,
	"challenge" text NOT NULL,
	"tool_name" text NOT NULL,
	"arguments" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "passkey" (
	"id" text PRIMARY KEY NOT NULL,
	"visitor_id" text NOT NULL,
	"public_key" text NOT NULL,
	"counter" bigint NOT NULL,
	"transports" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spent_token" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservation" (
	"id" text PRIMARY KEY NOT NULL,
	"visitor_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"cancelled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reservation_item" (
	"reservation_id" text NOT NULL,
	"slug" text NOT NULL,
	"quantity" integer NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "reservation_item_reservation_id_slug_pk" PRIMARY KEY("reservation_id","slug"),
	CONSTRAINT "reservation_item_quantity_positive" CHECK ("reservation_item"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "reservation_item" ADD CONSTRAINT "reservation_item_reservation_id_reservation_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "passkey_visitor_idx" ON "passkey" USING btree ("visitor_id");--> statement-breakpoint
CREATE INDEX "reservation_visitor_idx" ON "reservation" USING btree ("visitor_id","created_at");