import Link from "next/link";
import type { RankedCandidate } from "@/lib/repositories/evaluation";
import { recommendationMeta } from "@/lib/ui/score";

/** Initials fallback while candidate photos aren't stored (data phase). */
function initials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0] ?? "";
  const b = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (a + b).toUpperCase() || "?";
}

export function CandidateShortlist({
  roleId,
  rows,
}: {
  roleId: string;
  rows: RankedCandidate[];
}) {
  return (
    <div className="cand-grid">
      {rows.map((row) => {
        const { label, toneClass } = recommendationMeta(row.recommendation);
        return (
          <Link
            key={row.evaluationId}
            href={`/roles/${roleId}/evaluations/${row.evaluationId}`}
            className="cand-card"
          >
            <div className="cand-avatar" aria-hidden="true">
              {initials(row.name)}
            </div>
            <div className="cand-card-body">
              <h2 className="cand-card-name">{row.name ?? "Unnamed candidate"}</h2>
              {row.headline ? <p className="cand-card-title">{row.headline}</p> : null}
              <p className={`cand-card-note ${toneClass}`}>
                <b>{label}</b> · <span className="num">{row.overallScore}</span>/100
              </p>
              <span className="cand-card-link">View profile →</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
