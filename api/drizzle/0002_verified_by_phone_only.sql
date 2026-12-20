ALTER TABLE "profiles" ALTER COLUMN "verification_tier" SET DEFAULT 0;--> statement-breakpoint
-- Google-only accounts were saved as "phone verified" by the old default.
UPDATE "profiles" SET "verification_tier" = 0 FROM "users" WHERE "users"."id" = "profiles"."user_id" AND "users"."phone_e164" IS NULL AND "profiles"."verification_tier" = 1;
