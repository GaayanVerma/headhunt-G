import { z } from "zod";
import { OrgRole } from "@/lib/auth/permissions";
import { RECOMMENDATIONS } from "@/lib/domain/evaluation";
import { JOURNEY_TAGS, READINESS_DIMENSIONS } from "@/lib/domain/profile";

/** Optional trimmed string: a non-empty value, or null to clear (forms send null for blanks). */
const nstr = (max = 2000) => z.string().trim().min(1).max(max).nullish();
const tagList = z.array(z.string().trim().min(1)).max(40);

/** Body schema for POST /api/roles. */
export const createRoleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  rawJd: z
    .string()
    .trim()
    .min(10, "Paste at least a few lines of the job description")
    .max(50_000, "Job description is too long (50k character limit)"),
});

export type CreateRoleDto = z.infer<typeof createRoleSchema>;

/** Pasted candidate text (the textarea fallback to PDF upload). */
export const candidateTextSchema = z
  .string()
  .trim()
  .min(1, "Paste the candidate's profile text")
  .max(50_000, "Profile text is too long (50k character limit)");

/** Vercel serverless body limit is 4.5 MB; LinkedIn PDFs are well under this. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Candidate photo upload cap — comfortably under the serverless body limit. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/**
 * Accepted candidate-photo content types. SVG is intentionally excluded — it
 * can carry scripts, and the photo is served from our origin via a redirect.
 */
export const PHOTO_MIME_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

/** A list of non-empty trimmed strings (skills, domains, responsibilities, …). */
const stringList = z.array(z.string().trim().min(1)).max(60);

/**
 * Admin edit of a role's fields. Optional scalars are `nullish`: `null` clears
 * the column, `undefined` leaves it unchanged. Mirrors the `roles` columns.
 */
export const updateRoleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  rawJd: z.string().trim().min(1, "Job description is required").max(50_000),
  seniority: z.string().trim().max(80).nullish(),
  minYearsExperience: z.number().int().min(0).max(60).nullish(),
  location: z.string().trim().max(160).nullish(),
  mustHaveSkills: stringList,
  niceToHaveSkills: stringList,
  domains: stringList,
  responsibilities: stringList,
});

export type UpdateRoleDto = z.infer<typeof updateRoleSchema>;

/** Admin edit of a candidate's scalar fields (mirrors the `candidates` columns). */
export const updateCandidateSchema = z.object({
  name: nstr(200),
  headline: nstr(300),
  location: nstr(160),
  summary: nstr(5000),
  narrative: nstr(8000),
  photoUrl: nstr(2000),
  totalYearsExperience: z.number().min(0).max(60).nullish(),
});

export type UpdateCandidateDto = z.infer<typeof updateCandidateSchema>;

/**
 * Admin edit of a candidate's child collections. The whole set is replaced on
 * save (delete-all + re-insert in `sort_order`), so each array is the full
 * intended state. Tag kind/label are flat here (mapped to columns on write).
 */
export const candidateCollectionsSchema = z.object({
  experiences: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Experience needs a title").max(200),
        company: nstr(200),
        startDate: nstr(40),
        endDate: nstr(40),
        description: nstr(4000),
        context: nstr(120),
        tagKind: z.enum(JOURNEY_TAGS).nullish(),
        tagLabel: nstr(80),
        note: nstr(300),
      }),
    )
    .max(60),
  education: z
    .array(
      z.object({
        school: z.string().trim().min(1, "Education needs a school").max(200),
        degree: nstr(120),
        field: nstr(120),
        year: nstr(40),
      }),
    )
    .max(40),
  skillGroups: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Skill group needs a label").max(120),
        skills: tagList,
      }),
    )
    .max(30),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Project needs a name").max(200),
        kind: nstr(80),
        summary: z.string().trim().min(1, "Project needs a summary").max(4000),
        tech: tagList,
        href: nstr(2000),
      }),
    )
    .max(50),
  externalSources: z
    .array(
      z.object({
        category: z.string().trim().min(1, "Source needs a category").max(80),
        label: z.string().trim().min(1, "Source needs a label").max(300),
        href: z.string().trim().min(1, "Source needs a URL").max(2000),
        subtitle: nstr(160),
      }),
    )
    .max(50),
});

export type CandidateCollectionsDto = z.infer<typeof candidateCollectionsSchema>;

export const evaluationReadinessSchema = z.object({
  recommendation: z.enum(RECOMMENDATIONS),
  dimensions: z
    .array(
      z.object({
        dimension: z.enum(READINESS_DIMENSIONS, "Pick a dimension for every row"),
        score: z
          .number("Every dimension needs a score")
          .int("Score must be a whole number")
          .min(0, "Score must be between 0 and 100")
          .max(100, "Score must be between 0 and 100"),
        summary: z.string().trim().min(1, "Each dimension needs a summary").max(4000),
        evidence: z.array(z.string().trim().min(1)).max(12),
      }),
    )
    .min(1, "Add at least one readiness dimension")
    .max(READINESS_DIMENSIONS.length)
    .refine(
      (dims) => new Set(dims.map((d) => d.dimension)).size === dims.length,
      "Each dimension can only appear once",
    ),
});

export type EvaluationReadinessDto = z.infer<typeof evaluationReadinessSchema>;

export const setMemberRoleSchema = z.object({
  role: z.enum(OrgRole),
});

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address").max(320)),
});

export const registerFromInvitationSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

/** POC-issued invitation to register and stand up a brand-new organization. */
export const founderInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address").max(320)),
  name: z.string().trim().max(120).nullish(),
  suggestedOrgName: z.string().trim().max(200).nullish(),
});
