import { z } from "zod";
import { READINESS_DIMENSIONS } from "./profile";

export const RECOMMENDATIONS = [
  "strong_match",
  "possible_match",
  "weak_match",
  "not_a_match",
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number];

const score = z.number().int().min(0).max(100);

/** One startup-readiness dimension as the LLM must return it (§05). */
export const readinessDimensionResultSchema = z.object({
  dimension: z.enum(READINESS_DIMENSIONS),
  score,
  summary: z.string(),
  evidence: z.array(z.string()).default([]),
});

export type ReadinessDimensionResult = z.infer<typeof readinessDimensionResultSchema>;

/**
 * The structured verdict the LLM must return for a (role, candidate) pair —
 * an overall readiness score, a recommendation tier, and the four
 * startup-readiness dimensions (ownership, ambition, execution, learnability),
 * each scored with supporting evidence. Validated with Zod so a malformed
 * response is rejected/retried rather than persisted.
 */
export const evaluationResultSchema = z.object({
  overallScore: score,
  recommendation: z.enum(RECOMMENDATIONS),
  readiness: z.array(readinessDimensionResultSchema),
});

export type EvaluationResult = z.infer<typeof evaluationResultSchema>;
