CREATE TABLE IF NOT EXISTS "founder_invitation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "name" text,
  "suggested_org_name" text,
  "status" text DEFAULT 'pending' NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "invited_by_user_id" text NOT NULL,
  "accepted_user_id" text,
  "organization_id" text
);
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'founder_invitation_invited_by_user_id_user_id_fk') THEN
    ALTER TABLE "founder_invitation"
      ADD CONSTRAINT "founder_invitation_invited_by_user_id_user_id_fk"
      FOREIGN KEY ("invited_by_user_id") REFERENCES "user"("id") ON DELETE cascade;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'founder_invitation_accepted_user_id_user_id_fk') THEN
    ALTER TABLE "founder_invitation"
      ADD CONSTRAINT "founder_invitation_accepted_user_id_user_id_fk"
      FOREIGN KEY ("accepted_user_id") REFERENCES "user"("id") ON DELETE set null;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'founder_invitation_organization_id_organization_id_fk') THEN
    ALTER TABLE "founder_invitation"
      ADD CONSTRAINT "founder_invitation_organization_id_organization_id_fk"
      FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE set null;
  END IF;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "founder_invitation_email_idx" ON "founder_invitation" ("email");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "founder_invitation_accepted_user_id_idx" ON "founder_invitation" ("accepted_user_id");
