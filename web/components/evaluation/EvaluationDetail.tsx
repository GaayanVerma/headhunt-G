import type { CSSProperties } from "react";
import type { EvaluationRow } from "@/lib/db/schema";
import { DIMENSIONS, type Dimension } from "@/lib/domain/evaluation";
import { DimensionScoreBar } from "./DimensionScoreBar";
import { RecommendationBadge } from "./RecommendationBadge";
import { ScoreRing } from "./ScoreRing";

const DIMENSION_LABELS: Record<Dimension, string> = {
  skills: "Skills",
  experience: "Experience",
  seniority: "Seniority",
  domain: "Domain",
  education: "Education",
};

const sectionGap: CSSProperties = { marginTop: "var(--space-8)" };

export function EvaluationDetail({
  evaluation,
}: {
  evaluation: EvaluationRow;
}) {
  return (
    <div className="eval-grid">
      <aside className="eval-aside">
        <ScoreRing score={evaluation.overallScore} />
        <RecommendationBadge recommendation={evaluation.recommendation} />
        <p className="muted num">model · {evaluation.model}</p>
      </aside>

      <div>
        <div className="dims" data-testid="dimension-bars">
          {DIMENSIONS.map((dimension) => (
            <DimensionScoreBar
              key={dimension}
              label={DIMENSION_LABELS[dimension]}
              score={evaluation.dimensionScores[dimension]}
            />
          ))}
        </div>

        <div className="sg-grid" style={sectionGap}>
          <section className="sg-col is-strength">
            <h2>Strengths</h2>
            {evaluation.strengths.length > 0 ? (
              <ul>
                {evaluation.strengths.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">None identified.</p>
            )}
          </section>
          <section className="sg-col is-gap">
            <h2>Gaps</h2>
            {evaluation.gaps.length > 0 ? (
              <ul>
                {evaluation.gaps.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">None identified.</p>
            )}
          </section>
        </div>

        <p className="rationale" data-testid="rationale">
          {evaluation.rationale}
        </p>
      </div>
    </div>
  );
}
