import { z } from "zod";

/**
 * Structured requirements extracted from a free-text job description. This is
 * the shape the LLM is asked to produce when a recruiter pastes a JD, and the
 * shape the evaluator scores a candidate against.
 */
export const roleRequirementsSchema = z.object({
  title: z.string(),
  seniority: z.string().optional(),
  mustHaveSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
  minYearsExperience: z.number().int().nonnegative().optional(),
  domains: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  location: z.string().optional(),
});

export type RoleRequirements = z.infer<typeof roleRequirementsSchema>;
