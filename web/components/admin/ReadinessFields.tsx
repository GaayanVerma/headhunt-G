"use client";

import type { EvaluationReadinessRow } from "@/lib/db/schema";
import { RECOMMENDATIONS, type Recommendation } from "@/lib/domain/evaluation";
import {
  overallReadinessScore,
  READINESS_DIMENSIONS,
  READINESS_TITLES,
  readinessBand,
} from "@/lib/domain/profile";
import type { CandidateEvaluationSummary } from "@/lib/repositories/evaluation";
import { recommendationMeta } from "@/lib/ui/score";
import { CollectionEditor, type FieldDef, type Option, type Row } from "./CollectionEditor";
import type { EvaluationReadinessDto } from "@/lib/validation/forms";

const DIMENSION_OPTIONS: Option[] = READINESS_DIMENSIONS.map((key) => ({
  value: key,
  label: READINESS_TITLES[key],
}));

const READINESS_FIELDS: FieldDef[] = [
  { key: "dimension", label: "Dimension", type: "select", options: DIMENSION_OPTIONS },
  { key: "score", label: "Score (0-100)", type: "number", min: 0, max: 100 },
  { key: "summary", label: "Summary", type: "textarea" },
  { key: "evidence", label: "Evidence (one per line)", type: "lines" },
];

export interface ReadinessState {
  rows: Row[];
  recommendation: Recommendation;
}

const text = (v: string | string[] | undefined): string => (typeof v === "string" ? v.trim() : "");

export function readinessStateFrom(
  readiness: EvaluationReadinessRow[],
  evaluation: CandidateEvaluationSummary | null,
): ReadinessState {
  const order = (key: string) => {
    const i = READINESS_DIMENSIONS.indexOf(key as (typeof READINESS_DIMENSIONS)[number]);
    return i === -1 ? READINESS_DIMENSIONS.length : i;
  };
  return {
    rows: [...readiness]
      .sort((a, b) => order(a.dimension) - order(b.dimension))
      .map((r) => ({
        dimension: r.dimension,
        score: String(r.score),
        summary: r.summary,
        evidence: r.evidence,
      })),
    recommendation: evaluation?.recommendation ?? "possible_match",
  };
}

export function toReadinessInput(state: ReadinessState): EvaluationReadinessDto {
  return {
    recommendation: state.recommendation,
    dimensions: state.rows.map((r) => ({
      dimension: text(r.dimension) as EvaluationReadinessDto["dimensions"][number]["dimension"],
      score: Number(text(r.score)),
      summary: text(r.summary),
      evidence: (Array.isArray(r.evidence) ? r.evidence : [])
        .map((line) => line.trim())
        .filter(Boolean),
    })),
  };
}

export function ReadinessFields({
  evaluations,
  evaluation,
  state,
  onChange,
  onSwitchEvaluation,
  disabled,
}: {
  evaluations: CandidateEvaluationSummary[];
  evaluation: CandidateEvaluationSummary | null;
  state: ReadinessState;
  onChange: (next: ReadinessState) => void;
  onSwitchEvaluation: (evaluationId: string) => void;
  disabled: boolean;
}) {
  if (!evaluation) {
    return (
      <section className="admin-section">
        <h2 className="admin-section-heading">Startup readiness (§05)</h2>
        <p className="admin-section-lede">
          This candidate has no evaluation yet. Readiness is produced by evaluating them against a
          role, and can be edited here afterwards.
        </p>
      </section>
    );
  }

  const scores = state.rows.map((r) => Number(text(r.score))).filter((n) => Number.isFinite(n));
  const overall = overallReadinessScore(scores);

  return (
    <section className="admin-section">
      <h2 className="admin-section-heading">Startup readiness (§05)</h2>
      <p className="admin-section-lede">
        Scored per evaluation, not per candidate. Saving re-derives the overall score, which
        reorders the role&apos;s shortlist.
      </p>

      <div className="field-row">
        {evaluations.length > 1 ? (
          <div className="field">
            <label className="field-label" htmlFor="readiness-evaluation">
              Evaluation
            </label>
            <select
              id="readiness-evaluation"
              className="input"
              value={evaluation.id}
              disabled={disabled}
              onChange={(e) => onSwitchEvaluation(e.target.value)}
            >
              {evaluations.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.roleTitle} · {e.overallScore}/100
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="field">
          <label className="field-label" htmlFor="readiness-recommendation">
            Recommendation
          </label>
          <select
            id="readiness-recommendation"
            className="input"
            value={state.recommendation}
            onChange={(e) =>
              onChange({ ...state, recommendation: e.target.value as Recommendation })
            }
          >
            {RECOMMENDATIONS.map((rec) => (
              <option key={rec} value={rec}>
                {recommendationMeta(rec).label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <span className="field-label">Overall (derived)</span>
          <p className="admin-derived">
            {overall} / 100 · {readinessBand(overall)}
          </p>
        </div>
      </div>

      <CollectionEditor
        title="Dimensions"
        items={state.rows}
        fields={READINESS_FIELDS}
        onChange={(rows) => onChange({ ...state, rows })}
        maxItems={READINESS_DIMENSIONS.length}
        reorderable={false}
        blank={() => ({ dimension: "", score: "", summary: "", evidence: [] })}
      />
    </section>
  );
}
