-- Provenance tagging for auto-derived project/external-source rows (e.g.
-- pulled from a candidate's GitHub repos or résumé links rather than
-- curated), so the UI can show an "extracted from GitHub" style badge.
-- Additive/non-breaking: nullable column, existing rows unaffected.
ALTER TABLE "candidate_projects" ADD COLUMN "source_type" text;
ALTER TABLE "candidate_external_sources" ADD COLUMN "source_type" text;
