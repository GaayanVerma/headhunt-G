-- Fidelity redesign: replace the JSONB domain tables with a fully relational
-- schema (no JSONB). Nothing is in production, so we drop and recreate the three
-- domain tables and add the candidate/evaluation child tables. Better Auth tables
-- are untouched. Hand-written (meta snapshots are out of sync with 0003).
DROP TABLE IF EXISTS "evaluations" CASCADE;
--> statement-breakpoint
DROP TABLE IF EXISTS "candidates" CASCADE;
--> statement-breakpoint
DROP TABLE IF EXISTS "roles" CASCADE;
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
	"title" text NOT NULL,
	"raw_jd" text NOT NULL,
	"seniority" text,
	"min_years_experience" integer,
	"location" text,
	"must_have_skills" text[] DEFAULT '{}' NOT NULL,
	"nice_to_have_skills" text[] DEFAULT '{}' NOT NULL,
	"domains" text[] DEFAULT '{}' NOT NULL,
	"responsibilities" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "roles_org_id_idx" ON "roles" USING btree ("org_id");
--> statement-breakpoint
CREATE TABLE "candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
	"name" text,
	"headline" text,
	"location" text,
	"summary" text,
	"narrative" text,
	"photo_url" text,
	"resume_filename" text,
	"resume_url" text,
	"total_years_experience" real,
	"raw_text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "candidates_org_id_idx" ON "candidates" USING btree ("org_id");
--> statement-breakpoint
CREATE TABLE "candidate_experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"title" text NOT NULL,
	"company" text,
	"start_date" text,
	"end_date" text,
	"description" text,
	"context" text,
	"tag_kind" text,
	"tag_label" text,
	"note" text
);
--> statement-breakpoint
CREATE INDEX "candidate_experiences_candidate_id_idx" ON "candidate_experiences" USING btree ("candidate_id");
--> statement-breakpoint
CREATE TABLE "candidate_education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"school" text NOT NULL,
	"degree" text,
	"field" text,
	"year" text
);
--> statement-breakpoint
CREATE INDEX "candidate_education_candidate_id_idx" ON "candidate_education" USING btree ("candidate_id");
--> statement-breakpoint
CREATE TABLE "candidate_skill_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"label" text NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "candidate_skill_groups_candidate_id_idx" ON "candidate_skill_groups" USING btree ("candidate_id");
--> statement-breakpoint
CREATE TABLE "candidate_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"kind" text,
	"summary" text NOT NULL,
	"tech" text[] DEFAULT '{}' NOT NULL,
	"href" text
);
--> statement-breakpoint
CREATE INDEX "candidate_projects_candidate_id_idx" ON "candidate_projects" USING btree ("candidate_id");
--> statement-breakpoint
CREATE TABLE "candidate_external_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"category" text NOT NULL,
	"label" text NOT NULL,
	"href" text NOT NULL,
	"subtitle" text
);
--> statement-breakpoint
CREATE INDEX "candidate_external_sources_candidate_id_idx" ON "candidate_external_sources" USING btree ("candidate_id");
--> statement-breakpoint
CREATE TABLE "evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" text NOT NULL REFERENCES "organization"("id") ON DELETE cascade,
	"role_id" uuid NOT NULL REFERENCES "roles"("id") ON DELETE cascade,
	"candidate_id" uuid NOT NULL REFERENCES "candidates"("id") ON DELETE cascade,
	"overall_score" integer NOT NULL,
	"recommendation" text NOT NULL,
	"decision" text,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evaluations_role_candidate_uniq" UNIQUE("role_id","candidate_id")
);
--> statement-breakpoint
CREATE INDEX "evaluations_role_score_idx" ON "evaluations" USING btree ("role_id","overall_score");
--> statement-breakpoint
CREATE INDEX "evaluations_org_id_idx" ON "evaluations" USING btree ("org_id");
--> statement-breakpoint
CREATE TABLE "evaluation_readiness" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"evaluation_id" uuid NOT NULL REFERENCES "evaluations"("id") ON DELETE cascade,
	"dimension" text NOT NULL,
	"score" integer NOT NULL,
	"summary" text NOT NULL,
	"evidence" text[] DEFAULT '{}' NOT NULL,
	CONSTRAINT "evaluation_readiness_eval_dim_uniq" UNIQUE("evaluation_id","dimension")
);
--> statement-breakpoint
CREATE INDEX "evaluation_readiness_evaluation_id_idx" ON "evaluation_readiness" USING btree ("evaluation_id");
