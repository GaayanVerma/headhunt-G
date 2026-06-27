import type { CSSProperties } from "react";
import type { ReadinessDimension } from "@/lib/domain/profile";

/** One startup-readiness dimension: score, banded bar, summary, evidence (§05). */
export function ReadinessCard({ dimension }: { dimension: ReadinessDimension }) {
  const fill = { "--fill": `${Math.max(0, Math.min(100, dimension.score))}%` } as CSSProperties;
  return (
    <article className="rcard">
      <div className="rcard-head">
        <h3 className="rcard-title">{dimension.title}</h3>
        <span className="rcard-score">
          {dimension.score}
          <span className="rcard-score-max">/100</span>
        </span>
      </div>

      <div className="rcard-bar" style={fill}>
        <span className="rcard-bar-fill" />
      </div>
      <div className="rcard-scale">
        <span className="rcard-band">{dimension.band}</span>
        <span className="rcard-scale-key">Low · Med · High · Exceptional</span>
      </div>

      <p className="rcard-summary">{dimension.summary}</p>

      {dimension.evidence.length > 0 ? (
        <div className="rcard-evidence">
          <span className="rcard-evidence-label">Supporting evidence</span>
          <ul>
            {dimension.evidence.map((item, i) => (
              <li key={i}>
                <span className="rcard-dash" aria-hidden="true">
                  —
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
