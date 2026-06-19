"use client";

import type { CSSProperties } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { scoreTier } from "@/lib/ui/score";

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface ScoreRingProps {
  score: number;
  label?: string;
}

/** Overall-score ring. Animates `stroke-dashoffset` (compositor-friendly);
 *  reduced-motion renders the final arc statically. */
export function ScoreRing({ score, label = "Overall" }: ScoreRingProps) {
  const reduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, score));
  const targetOffset = CIRCUMFERENCE * (1 - clamped / 100);

  const style: CSSProperties = {
    ["--circ" as string]: CIRCUMFERENCE,
    ["--target-offset" as string]: targetOffset,
    ["--tone" as string]: `var(--color-score-${scoreTier(score)})`,
  };

  return (
    <div
      className={`ring ${reduced ? "is-static" : ""}`}
      style={style}
      role="img"
      aria-label={`Overall match score: ${score} out of 100`}
      data-testid="overall-score"
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="ring-track" cx="60" cy="60" r={RADIUS} />
        <circle className="ring-value" cx="60" cy="60" r={RADIUS} />
      </svg>
      <div className="ring-label">
        <span className="num">{score}</span>
        <small>{label}</small>
      </div>
    </div>
  );
}
