import { SectionHead } from "./SectionHead";

/** The AI executive summary, with its provenance caption. */
export function CandidateNarrative({
  number,
  narrative,
}: {
  number: string;
  narrative?: { body: string; caption?: string };
}) {
  if (!narrative) return null;

  return (
    <section className="profile-section" aria-labelledby="narrative-heading">
      <SectionHead number={number} title="Technical + Culture Round Notes" />
      <div className="profile-narrative">
        <p className="profile-narrative-body">{narrative.body}</p>
        {narrative.caption ? (
          <p className="profile-narrative-caption">{narrative.caption}</p>
        ) : null}
      </div>
    </section>
  );
}
