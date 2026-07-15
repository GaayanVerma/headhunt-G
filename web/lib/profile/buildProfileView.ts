import type { EvaluationReadinessRow, EvaluationRow } from "@/lib/db/schema";
import type {
  CandidateExperienceRow,
  CandidateRow,
} from "@/lib/db/schema";
import type { CandidateWithDetail } from "@/lib/repositories/candidate";
import {
  type CandidateProfileView,
  type JourneyEntry,
  READINESS_DIMENSIONS,
  READINESS_TITLES,
  type ReadinessDimension,
  readinessBand,
  type SnapshotFact,
} from "@/lib/domain/profile";

/** "5.67" years → "5 yrs 8 mo". */
function formatExperience(years: number): string {
  const whole = Math.floor(years);
  const months = Math.round((years - whole) * 12);
  const y = `${whole} ${whole === 1 ? "yr" : "yrs"}`;
  return months > 0 ? `${y} ${months} mo` : y;
}

function snapshotFacts(candidate: CandidateRow, detail: CandidateWithDetail, overall: number): SnapshotFact[] {
  const edu = detail.education[0];
  const facts: SnapshotFact[] = [];
  if (typeof candidate.totalYearsExperience === "number") {
    facts.push({ label: "Experience", value: formatExperience(candidate.totalYearsExperience) });
  }
  if (candidate.location) facts.push({ label: "Location", value: candidate.location });
  if (edu?.year) facts.push({ label: "Graduation", value: edu.year });
  if (edu?.degree) {
    facts.push({ label: "Degree", value: edu.field ? `${edu.degree}, ${edu.field}` : edu.degree });
  }
  if (edu?.school) facts.push({ label: "Education", value: edu.school });
  facts.push({ label: "Readiness", value: `${overall} / 100` });
  return facts;
}

function toJourneyEntry(e: CandidateExperienceRow): JourneyEntry {
  const period = `${e.startDate?.trim() || "—"} — ${e.endDate?.trim() || "Now"}`;
  return {
    period,
    org: e.company || e.title,
    role: e.company ? e.title : "",
    context: e.context ?? undefined,
    tag: e.tagKind ? { kind: e.tagKind, label: e.tagLabel ?? e.tagKind } : undefined,
    note: e.note ?? undefined,
  };
}

function readinessDimensions(rows: EvaluationReadinessRow[]): ReadinessDimension[] {
  const byKey = new Map(rows.map((r) => [r.dimension, r]));
  return READINESS_DIMENSIONS.flatMap((key) => {
    const row = byKey.get(key);
    if (!row) return [];
    return [
      {
        key,
        title: READINESS_TITLES[key],
        score: row.score,
        band: readinessBand(row.score),
        summary: row.summary,
        evidence: row.evidence,
      },
    ];
  });
}

/** Assemble the Candidate Profile view model from the relational rows. */
export function buildProfileView(
  detail: CandidateWithDetail,
  evaluation: EvaluationRow,
  readiness: EvaluationReadinessRow[],
): CandidateProfileView {
  const { candidate } = detail;
  return {
    name: candidate.name ?? "Unnamed candidate",
    title: candidate.headline ?? undefined,
    photoUrl: candidate.photoUrl ?? undefined,
    facts: snapshotFacts(candidate, detail, evaluation.overallScore),
    journey: detail.experiences.map(toJourneyEntry),
    skillCategories: detail.skillGroups.map((g) => ({ label: g.label, skills: g.skills })),
    projects: detail.projects.map((p) => ({
      name: p.name,
      kind: p.kind ?? undefined,
      summary: p.summary,
      tech: p.tech,
      href: p.href ?? undefined,
    })),
    resume: candidate.resumeFilename
      ? {
          filename: candidate.resumeFilename,
          // Stable app route that issues a presigned URL; absent when no file is stored.
          href: candidate.resumeKey ? `/api/candidates/${candidate.id}/resume` : undefined,
        }
      : undefined,
    narrative: candidate.narrative ? { body: candidate.narrative } : undefined,
    readiness: { overall: evaluation.overallScore, dimensions: readinessDimensions(readiness) },
    externalSources: detail.externalSources.map((s) => ({
      category: s.category,
      label: s.label,
      href: s.href,
      subtitle: s.subtitle ?? undefined,
    })),
    decision: evaluation.decision ?? null,
  };
}
