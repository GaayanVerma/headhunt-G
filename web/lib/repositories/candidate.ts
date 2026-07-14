import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  candidateEducation,
  candidateExperiences,
  candidateExternalSources,
  candidateProjects,
  candidateSkillGroups,
  candidates,
  type CandidateEducationRow,
  type CandidateExperienceRow,
  type CandidateExternalSourceRow,
  type CandidateProjectRow,
  type CandidateRow,
  type CandidateSkillGroupRow,
} from "@/lib/db/schema";
import type { CandidateProfile } from "@/lib/domain/candidate";
import type { CandidateCollectionsDto } from "@/lib/validation/forms";
import { withRetry } from "./utils";

/**
 * Default page size. Kept well under the Data API's 1 MB response ceiling
 * because `raw_text` can be a multi-KB LinkedIn export blob.
 */
const DEFAULT_LIMIT = 50;

/** A candidate row joined with its ordered child collections. */
export interface CandidateWithDetail {
  candidate: CandidateRow;
  experiences: CandidateExperienceRow[];
  education: CandidateEducationRow[];
  skillGroups: CandidateSkillGroupRow[];
  projects: CandidateProjectRow[];
  externalSources: CandidateExternalSourceRow[];
}

export interface CreateCandidateInput {
  rawText: string;
  profile: CandidateProfile;
  resumeFilename?: string;
  resumeUrl?: string;
}

export interface ListOptions {
  limit?: number;
  offset?: number;
}

// Every function is scoped to `orgId`; child rows inherit the tenant via their parent.

export async function findAllCandidates(
  orgId: string,
  opts: ListOptions = {},
): Promise<CandidateRow[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const offset = opts.offset ?? 0;
  return withRetry(() =>
    db
      .select()
      .from(candidates)
      .where(eq(candidates.orgId, orgId))
      .orderBy(desc(candidates.createdAt))
      .limit(limit)
      .offset(offset),
  );
}

export async function findCandidateRowById(
  orgId: string,
  id: string,
): Promise<CandidateRow | null> {
  const rows = await withRetry(() =>
    db
      .select()
      .from(candidates)
      .where(and(eq(candidates.orgId, orgId), eq(candidates.id, id)))
      .limit(1),
  );
  return rows[0] ?? null;
}

/** Fetch a candidate and all of its ordered child collections. */
export async function findCandidateById(
  orgId: string,
  id: string,
): Promise<CandidateWithDetail | null> {
  const candidate = await findCandidateRowById(orgId, id);
  if (!candidate) return null;

  const [experiences, education, skillGroups, projects, externalSources] = await withRetry(() =>
    Promise.all([
      db.select().from(candidateExperiences).where(eq(candidateExperiences.candidateId, id)).orderBy(asc(candidateExperiences.sortOrder)),
      db.select().from(candidateEducation).where(eq(candidateEducation.candidateId, id)).orderBy(asc(candidateEducation.sortOrder)),
      db.select().from(candidateSkillGroups).where(eq(candidateSkillGroups.candidateId, id)).orderBy(asc(candidateSkillGroups.sortOrder)),
      db.select().from(candidateProjects).where(eq(candidateProjects.candidateId, id)).orderBy(asc(candidateProjects.sortOrder)),
      db.select().from(candidateExternalSources).where(eq(candidateExternalSources.candidateId, id)).orderBy(asc(candidateExternalSources.sortOrder)),
    ]),
  );

  return { candidate, experiences, education, skillGroups, projects, externalSources };
}

/** Insert a candidate and decompose its profile into the child tables. */
export async function createCandidate(
  orgId: string,
  input: CreateCandidateInput,
): Promise<CandidateWithDetail> {
  const p = input.profile;
  return withRetry(() =>
    db.transaction(async (tx) => {
      const [candidate] = await tx
        .insert(candidates)
        .values({
          orgId,
          name: p.name,
          headline: p.headline,
          location: p.location,
          summary: p.summary,
          narrative: p.narrative,
          photoUrl: p.photoUrl,
          resumeFilename: input.resumeFilename,
          resumeUrl: input.resumeUrl,
          totalYearsExperience: p.totalYearsExperience,
          rawText: input.rawText,
        })
        .returning();
      if (!candidate) throw new Error("createCandidate: insert returned no row");

      const id = candidate.id;
      if (p.experiences.length) {
        await tx.insert(candidateExperiences).values(
          p.experiences.map((e, i) => ({
            candidateId: id,
            sortOrder: i,
            title: e.title,
            company: e.company,
            startDate: e.startDate,
            endDate: e.endDate,
            description: e.description,
            context: e.context,
            tagKind: e.tag?.kind,
            tagLabel: e.tag?.label,
            note: e.note,
          })),
        );
      }
      if (p.education.length) {
        await tx.insert(candidateEducation).values(
          p.education.map((e, i) => ({ candidateId: id, sortOrder: i, ...e })),
        );
      }
      if (p.skillGroups.length) {
        await tx.insert(candidateSkillGroups).values(
          p.skillGroups.map((g, i) => ({ candidateId: id, sortOrder: i, label: g.label, skills: g.skills })),
        );
      }
      if (p.projects.length) {
        await tx.insert(candidateProjects).values(
          p.projects.map((pr, i) => ({
            candidateId: id,
            sortOrder: i,
            name: pr.name,
            kind: pr.kind,
            summary: pr.summary,
            tech: pr.tech,
            href: pr.href,
            sourceType: pr.sourceType,
          })),
        );
      }
      if (p.externalSources.length) {
        await tx.insert(candidateExternalSources).values(
          p.externalSources.map((s, i) => ({ candidateId: id, sortOrder: i, ...s })),
        );
      }

      return { candidate, experiences: [], education: [], skillGroups: [], projects: [], externalSources: [] };
    }),
  ).then(async (created) => (await findCandidateById(orgId, created.candidate.id)) ?? created);
}

/** Reassemble the normalization contract from persisted rows (for the eval prompt). */
export function toCandidateProfile(d: CandidateWithDetail): CandidateProfile {
  const c = d.candidate;
  return {
    name: c.name ?? undefined,
    headline: c.headline ?? undefined,
    location: c.location ?? undefined,
    summary: c.summary ?? undefined,
    narrative: c.narrative ?? undefined,
    photoUrl: c.photoUrl ?? undefined,
    totalYearsExperience: c.totalYearsExperience ?? undefined,
    experiences: d.experiences.map((e) => ({
      title: e.title,
      company: e.company ?? undefined,
      startDate: e.startDate ?? undefined,
      endDate: e.endDate ?? undefined,
      description: e.description ?? undefined,
      context: e.context ?? undefined,
      tag: e.tagKind ? { kind: e.tagKind, label: e.tagLabel ?? e.tagKind } : undefined,
      note: e.note ?? undefined,
    })),
    education: d.education.map((e) => ({
      school: e.school,
      degree: e.degree ?? undefined,
      field: e.field ?? undefined,
      year: e.year ?? undefined,
    })),
    skillGroups: d.skillGroups.map((g) => ({ label: g.label, skills: g.skills })),
    projects: d.projects.map((p) => ({
      name: p.name,
      kind: p.kind ?? undefined,
      summary: p.summary,
      tech: p.tech,
      href: p.href ?? undefined,
      sourceType: p.sourceType ?? undefined,
    })),
    externalSources: d.externalSources.map((s) => ({
      category: s.category,
      label: s.label,
      href: s.href,
      subtitle: s.subtitle ?? undefined,
      sourceType: s.sourceType ?? undefined,
    })),
  };
}

/** Patch a candidate's scalar fields (admin dashboard). */
export async function updateCandidate(
  orgId: string,
  id: string,
  patch: Partial<
    Pick<
      CandidateRow,
      | "name"
      | "headline"
      | "location"
      | "summary"
      | "narrative"
      | "photoUrl"
      | "resumeFilename"
      | "resumeUrl"
      | "resumeKey"
      | "totalYearsExperience"
    >
  >,
): Promise<CandidateRow | null> {
  const rows = await withRetry(() =>
    db
      .update(candidates)
      .set(patch)
      .where(and(eq(candidates.orgId, orgId), eq(candidates.id, id)))
      .returning(),
  );
  return rows[0] ?? null;
}

/**
 * Replace ALL of a candidate's child collections in one transaction
 * (delete-all + re-insert in array order as `sort_order`). Org-scoped: returns
 * false when the candidate is not in the caller's org. Used by the admin editor.
 */
export async function setCandidateCollections(
  orgId: string,
  candidateId: string,
  c: CandidateCollectionsDto,
): Promise<boolean> {
  const owner = await findCandidateRowById(orgId, candidateId);
  if (!owner) return false;

  await withRetry(() =>
    db.transaction(async (tx) => {
      await tx.delete(candidateExperiences).where(eq(candidateExperiences.candidateId, candidateId));
      await tx.delete(candidateEducation).where(eq(candidateEducation.candidateId, candidateId));
      await tx.delete(candidateSkillGroups).where(eq(candidateSkillGroups.candidateId, candidateId));
      await tx.delete(candidateProjects).where(eq(candidateProjects.candidateId, candidateId));
      await tx
        .delete(candidateExternalSources)
        .where(eq(candidateExternalSources.candidateId, candidateId));

      if (c.experiences.length) {
        await tx.insert(candidateExperiences).values(
          c.experiences.map((e, i) => ({
            candidateId,
            sortOrder: i,
            title: e.title,
            company: e.company,
            startDate: e.startDate,
            endDate: e.endDate,
            description: e.description,
            context: e.context,
            tagKind: e.tagKind,
            tagLabel: e.tagLabel,
            note: e.note,
          })),
        );
      }
      if (c.education.length) {
        await tx.insert(candidateEducation).values(
          c.education.map((e, i) => ({
            candidateId,
            sortOrder: i,
            school: e.school,
            degree: e.degree,
            field: e.field,
            year: e.year,
          })),
        );
      }
      if (c.skillGroups.length) {
        await tx.insert(candidateSkillGroups).values(
          c.skillGroups.map((g, i) => ({ candidateId, sortOrder: i, label: g.label, skills: g.skills })),
        );
      }
      if (c.projects.length) {
        await tx.insert(candidateProjects).values(
          c.projects.map((p, i) => ({
            candidateId,
            sortOrder: i,
            name: p.name,
            kind: p.kind,
            summary: p.summary,
            tech: p.tech,
            href: p.href,
          })),
        );
      }
      if (c.externalSources.length) {
        await tx.insert(candidateExternalSources).values(
          c.externalSources.map((s, i) => ({
            candidateId,
            sortOrder: i,
            category: s.category,
            label: s.label,
            href: s.href,
            subtitle: s.subtitle,
          })),
        );
      }
    }),
  );
  return true;
}
