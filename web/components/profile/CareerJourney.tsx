import { Fragment } from "react";
import type { JourneyEntry, JourneyTagKind } from "@/lib/domain/profile";
import { SectionHead } from "./SectionHead";

/** Tag glyph + legend label per journey-tag kind (colors come from CSS). */
const TAG_GLYPH: Record<JourneyTagKind, string> = {
  promotion: "▲",
  transition: "→",
  function: "⇄",
  pivot: "↗",
};

const LEGEND: { kind: JourneyTagKind; label: string }[] = [
  { kind: "promotion", label: "Promotion" },
  { kind: "transition", label: "Stage transition" },
  { kind: "function", label: "Function change" },
  { kind: "pivot", label: "Industry pivot" },
];

function JourneyCard({ entry }: { entry: JourneyEntry }) {
  return (
    <article className="jcard">
      <span className="jcard-period">{entry.period}</span>
      <h3 className="jcard-org">{entry.org}</h3>
      {entry.role ? <p className="jcard-role">{entry.role}</p> : null}
      {entry.context ? <span className="jcard-context">{entry.context}</span> : null}
      {entry.tag ? (
        <div className="jcard-tagwrap">
          <span className={`jcard-tag jcard-tag--${entry.tag.kind}`}>
            <span aria-hidden="true">{TAG_GLYPH[entry.tag.kind]}</span> {entry.tag.label}
          </span>
          {entry.note ? <p className="jcard-note">{entry.note}</p> : null}
        </div>
      ) : null}
    </article>
  );
}

/** Career timeline + the tag-color legend. */
export function CareerJourney({ number, journey }: { number: string; journey: JourneyEntry[] }) {
  if (journey.length === 0) return null;

  return (
    <section className="profile-section" aria-labelledby="journey-heading">
      <SectionHead number={number} title="Career Journey">
        <p className="profile-sec-lede">
          Progression at a glance — promotions, pivots, and startup-stage transitions, left to right.
        </p>
      </SectionHead>

      <ol className="jtimeline">
        {journey.map((entry, i) => (
          <Fragment key={`${entry.org}-${entry.period}-${i}`}>
            <li className="jtimeline-item">
              <JourneyCard entry={entry} />
            </li>
            {i < journey.length - 1 ? (
              <li className="jtimeline-arrow" aria-hidden="true">
                →
              </li>
            ) : null}
          </Fragment>
        ))}
      </ol>

      <ul className="jlegend" aria-label="Timeline tag key">
        {LEGEND.map((item) => (
          <li className="jlegend-item" key={item.kind}>
            <span className={`jlegend-dot jlegend-dot--${item.kind}`} aria-hidden="true" />
            {item.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
