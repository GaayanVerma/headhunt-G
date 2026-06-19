import { z } from "zod";

/** The dimensions a candidate is scored on against a role. */
export const DIMENSIONS = [
  "skills",
  "experience",
  "seniority",
  "domain",
  "education",
] as const;

export type Dimension = (typeof DIMENSIONS)[number];

const dimensionScore = z.number().int().min(0).max(100);

export const dimensionScoresSchema = z.object({
  skills: dimensionScore,
  experience: dimensionScore,
  seniority: dimensionScore,
  domain: dimensionScore,
  education: dimensionScore,
});

export type DimensionScores = z.infer<typeof dimensionScoresSchema>;

export const RECOMMENDATIONS = [
  "strong_match",
  "possible_match",
  "weak_match",
  "not_a_match",
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

/**
 * The structured verdict the LLM must return for a (role, candidate) pair.
 * Validated with Zod so a malformed model response is rejected and retried
 * rather than persisted.
 */
export const evaluationResultSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  recommendation: z.enum(RECOMMENDATIONS),
  dimensionScores: dimensionScoresSchema,
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  rationale: z.string(),
});

export type EvaluationResult = z.infer<typeof evaluationResultSchema>;
