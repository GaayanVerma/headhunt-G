import type { CSSProperties } from "react";
import { barScale, scoreTier } from "@/lib/ui/score";

interface DimensionScoreBarProps {
  label: string;
  score: number;
}

/** Animated scorecard bar. Fill uses `transform: scaleX()` (compositor-only);
 *  reduced-motion users see the final fill with no growth animation (CSS). */
export function DimensionScoreBar({ label, score }: DimensionScoreBarProps) {
  const style: CSSProperties = {
    // custom properties consumed by the .dim-fill rule
    ["--v" as string]: barScale(score),
    ["--tone" as string]: `var(--color-score-${scoreTier(score)})`,
  };

  return (
    <div className="dim">
      <span className="dim-label">{label}</span>
      <span className="dim-score num">{score}</span>
      <div
        className="dim-track"
        role="meter"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label} score: ${score} out of 100`}
      >
        <div className="dim-fill" style={style} />
      </div>
    </div>
  );
}
