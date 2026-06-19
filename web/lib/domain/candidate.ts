import { z } from "zod";

/**
 * One role/position from a candidate's history. Dates are kept as freeform
 * strings because LinkedIn exports them inconsistently ("2019", "Jan 2019",
 * "Present"); normalization into durations happens in the evaluation layer.
 */
export const experienceSchema = z.object({
  title: z.string(),
  company: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  description: z.string().optional(),
});

export const educationSchema = z.object({
  school: z.string(),
  degree: z.string().optional(),
  field: z.string().optional(),
  year: z.string().optional(),
});

/**
 * The normalized candidate profile the LLM produces from raw LinkedIn text.
 * Everything beyond the raw text is optional so a sparse profile still parses.
 */
export const candidateProfileSchema = z.object({
  name: z.string().optional(),
  headline: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()).default([]),
  experiences: z.array(experienceSchema).default([]),
  education: z.array(educationSchema).default([]),
  totalYearsExperience: z.number().nonnegative().optional(),
});

export type Experience = z.infer<typeof experienceSchema>;
export type Education = z.infer<typeof educationSchema>;
export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
