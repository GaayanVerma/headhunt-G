-- Résumé S3 storage: add the object-key column. Additive/non-breaking so the
-- currently-deployed app (which lists the old columns) keeps working until the
-- new code ships. `resume_url` is left vestigial, to drop in a later migration.
ALTER TABLE "candidates" ADD COLUMN "resume_key" text;
