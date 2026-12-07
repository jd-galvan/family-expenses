CREATE TYPE "public"."app_currency" AS ENUM('PEN', 'USD', 'EUR');--> statement-breakpoint
ALTER TABLE "app_credentials" ADD COLUMN "default_currency" "app_currency";