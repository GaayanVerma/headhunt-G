import type { Recommendation } from "@/lib/domain/evaluation";
import { recommendationMeta } from "@/lib/ui/score";

export function RecommendationBadge({
  recommendation,
}: {
  recommendation: Recommendation;
}) {
  const { label, toneClass } = recommendationMeta(recommendation);
  return (
    <span
      className={`rec-badge ${toneClass}`}
      role="status"
      aria-label={`Recommendation: ${label}`}
    >
      {label}
    </span>
  );
}
