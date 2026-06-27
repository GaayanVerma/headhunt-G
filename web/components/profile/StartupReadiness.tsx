import type { ReadinessDimension } from "@/lib/domain/profile";
import { ReadinessCard } from "./ReadinessCard";
import { SectionHead } from "./SectionHead";

/** Overall readiness + the four dimension cards. */
export function StartupReadiness({
  number,
  overall,
  dimensions,
}: {
  number: string;
  overall: number;
  dimensions: ReadinessDimension[];
}) {
  if (dimensions.length === 0) return null;

  return (
    <section className="profile-section" aria-labelledby="readiness-heading">
      <SectionHead number={number} title="Startup Readiness">
        <div className="profile-readiness-sub">
          <p className="profile-sec-lede">
            Latent signals that are hard to read from a résumé. Every score is backed by evidence.
          </p>
          <div className="profile-overall">
            <span className="profile-overall-label">Overall</span>
            <span className="profile-overall-score">
              {overall}
              <span className="profile-overall-max">/100</span>
            </span>
          </div>
        </div>
      </SectionHead>

      <div className="profile-readiness-grid">
        {dimensions.map((dim) => (
          <ReadinessCard key={dim.key} dimension={dim} />
        ))}
      </div>
    </section>
  );
}
