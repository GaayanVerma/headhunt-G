import type { CSSProperties } from "react";
import Link from "next/link";
import { DIMENSIONS } from "@/lib/domain/evaluation";
import type { RankedCandidate } from "@/lib/repositories/evaluation";
import { RecommendationBadge } from "@/components/evaluation/RecommendationBadge";
import { barScale, scoreTier } from "@/lib/ui/score";

export function CandidateRankTable({
  roleId,
  rows,
}: {
  roleId: string;
  rows: RankedCandidate[];
}) {
  return (
    <div
      className="rank"
      role="table"
      aria-label="Ranked candidates"
      aria-rowcount={rows.length + 1}
    >
      <div role="rowgroup">
        <div className="rank-row rank-head" role="row">
          <span role="columnheader">#</span>
          <span role="columnheader">Candidate</span>
          <span role="columnheader">Score</span>
          <span role="columnheader">Recommendation</span>
          <span role="columnheader">Dimensions</span>
          <span role="columnheader">
            <span className="sr-only">Actions</span>
          </span>
        </div>
      </div>

      <div className="rank-body" role="rowgroup">
        {rows.map((row, index) => (
          <div
            className="rank-row"
            role="row"
            aria-rowindex={index + 2}
            key={row.evaluationId}
            style={{ ["--i" as string]: index } as CSSProperties}
          >
            <span
              className={`rank-pos ${index === 0 ? "is-top" : ""} num`}
              role="cell"
            >
              {index + 1}
            </span>
            <span className="cand-cell" role="cell">
              <span className="cand-name">{row.name ?? "Unnamed candidate"}</span>
              {row.headline ? <span className="cand-head">{row.headline}</span> : null}
            </span>
            <span className={`score-cell score--${scoreTier(row.overallScore)}`} role="cell">
              <span className="num">{row.overallScore}</span>
              <span className="pct">/100</span>
            </span>
            <span className="rank-rec" role="cell">
              <RecommendationBadge recommendation={row.recommendation} />
            </span>
            <span className="minibars" role="cell" aria-hidden="true">
              {DIMENSIONS.map((dimension) => (
                <span
                  key={dimension}
                  className="minibar"
                  title={`${dimension}: ${row.dimensionScores[dimension]}`}
                  style={{ ["--v" as string]: barScale(row.dimensionScores[dimension]) } as CSSProperties}
                />
              ))}
            </span>
            <span className="rank-action" role="cell">
              <Link
                className="link-view"
                href={`/roles/${roleId}/evaluations/${row.evaluationId}`}
              >
                View
                <span className="sr-only"> evaluation for {row.name ?? "candidate"}</span>
              </Link>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
