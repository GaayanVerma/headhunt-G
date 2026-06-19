import type { Recommendation } from "@/lib/domain/evaluation";

export type ScoreTier = "high" | "mid" | "low";

/** Map a 0–100 score to a tier used for colour tokens (`score--high|mid|low`). */
export function scoreTier(score: number): ScoreTier {
  if (score >= 75) return "high";
  if (score >= 50) return "mid";
  return "low";
}

export interface RecommendationMeta {
  label: string;
  toneClass: "rec--strong" | "rec--possible" | "rec--weak" | "rec--not";
}

const RECOMMENDATION_META: Record<Recommendation, RecommendationMeta> = {
  strong_match: { label: "Strong match", toneClass: "rec--strong" },
  possible_match: { label: "Possible match", toneClass: "rec--possible" },
  weak_match: { label: "Weak match", toneClass: "rec--weak" },
  not_a_match: { label: "Not a match", toneClass: "rec--not" },
};

export function recommendationMeta(rec: Recommendation): RecommendationMeta {
  return RECOMMENDATION_META[rec];
}

/** Normalised 0–1 fraction for `transform: scaleX()/scaleY()` fills. */
export function barScale(score: number): number {
  return Math.max(0, Math.min(100, score)) / 100;
}
