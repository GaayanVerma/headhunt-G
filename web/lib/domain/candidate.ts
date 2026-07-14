import { z } from "zod";
import { JOURNEY_TAGS, SOURCE_TYPES } from "./profile";

/**
 * The normalization contract: the structured object the LLM produces from raw
 * LinkedIn/profile text, and the shape `createCandidate` decomposes into the
 * relational candidate + child tables. Everything beyond the raw text is
 * optional/defaulted so a sparse profile still parses.
 */

const journeyTag = z.object({
  kind: z.enum(JOURNEY_TAGS),
  label: z.string(),
});

/**
 * One timeline entry — a job or an education milestone. Dates are freeform
 * strings (LinkedIn exports them inconsistently: "2019", "Jan 2019", "Present").
 * `context`/`tag`/`note` drive the §02 journey card; the rest feed the eval prompt.
 */
export const experienceSchema = z.object({
  title: z.string(),
  company: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
  context: z.string().optional(),
  tag: journeyTag.optional(),
  note: z.string().optional(),
});

export const educationSchema = z.object({
  school: z.string(),
  degree: z.string().optional(),
  field: z.string().optional(),
  year: z.string().optional(),
});

export const skillGroupSchema = z.object({
  label: z.string(),
  skills: z.array(z.string()).default([]),
});

export const projectSchema = z.object({
  name: z.string(),
  kind: z.string().optional(),
  summary: z.string(),
  tech: z.array(z.string()).default([]),
  href: z.string().optional(),
  sourceType: z.enum(SOURCE_TYPES).optional(),
});

export const externalSourceSchema = z.object({
  category: z.string(),
  label: z.string(),
  href: z.string(),
  subtitle: z.string().optional(),
  sourceType: z.enum(SOURCE_TYPES).optional(),
});

export const candidateProfileSchema = z.object({
  name: z.string().optional(),
  headline: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  narrative: z.string().optional(),
  photoUrl: z.string().optional(),
  totalYearsExperience: z.number().nonnegative().optional(),
  experiences: z.array(experienceSchema).default([]),
  education: z.array(educationSchema).default([]),
  skillGroups: z.array(skillGroupSchema).default([]),
  projects: z.array(projectSchema).default([]),
  externalSources: z.array(externalSourceSchema).default([]),
});

/**
 * Generation schema for the LLM call. Anthropic's structured-output grammar caps
 * *optional* parameters at 24; defaulted arrays count as optional, which tips the
 * strict schema over the limit. Marking the top-level collections required (the
 * model emits `[]` when empty) keeps the grammar compilable, while validation
 * still runs against {@link candidateProfileSchema} (lenient, default-filled).
 */
export const candidateProfileGenSchema = candidateProfileSchema.extend({
  experiences: z.array(experienceSchema),
  education: z.array(educationSchema),
  skillGroups: z.array(skillGroupSchema),
  projects: z.array(projectSchema),
  externalSources: z.array(externalSourceSchema),
});

export type JourneyTag = z.infer<typeof journeyTag>;
export type Experience = z.infer<typeof experienceSchema>;
export type Education = z.infer<typeof educationSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ExternalSource = z.infer<typeof externalSourceSchema>;
export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
