import type { ExternalSource } from "@/lib/domain/profile";
import { SectionHead } from "./SectionHead";

/** Independently verifiable external links, as a card grid. */
export function ExternalProof({
  number,
  sources,
}: {
  number: string;
  sources: ExternalSource[];
}) {
  return (
    <section className="profile-section" aria-labelledby="proof-heading">
      <SectionHead number={number} title="External Proof">
        <p className="profile-sec-lede">
          Independently verify the claims above. Each source opens in a new tab.
        </p>
      </SectionHead>

      {sources.length > 0 ? (
        <div className="profile-proof-grid">
          {sources.map((source) => (
            <a
              className="proof-card"
              key={`${source.category}-${source.href}`}
              href={source.href}
              target="_blank"
              rel="noreferrer"
            >
              <span className="proof-card-cat">{source.category}</span>
              <span className="proof-card-label">
                {source.label} <span aria-hidden="true">↗</span>
              </span>
              {source.subtitle ? <span className="proof-card-sub">{source.subtitle}</span> : null}
            </a>
          ))}
        </div>
      ) : (
        <p className="profile-empty">No external sources discovered yet.</p>
      )}
    </section>
  );
}
