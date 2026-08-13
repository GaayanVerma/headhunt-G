DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'platform_role') THEN
    CREATE TYPE "platform_role" AS ENUM ('poc');
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "platform_role" "platform_role";
--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "platform_role" TYPE "platform_role" USING "platform_role"::"platform_role";
