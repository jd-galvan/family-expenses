CREATE TABLE "app_credentials" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"password_hash" text NOT NULL,
	CONSTRAINT "app_credentials_singleton" CHECK ("app_credentials"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "app_sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"credential_id" integer DEFAULT 1 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_sessions" ADD CONSTRAINT "app_sessions_credential_id_app_credentials_id_fk" FOREIGN KEY ("credential_id") REFERENCES "public"."app_credentials"("id") ON DELETE cascade ON UPDATE no action;