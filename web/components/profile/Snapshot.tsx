import type { CandidateProfileView } from "@/lib/domain/profile";
import { ProfilePhoto } from "./ProfilePhoto";
import { SectionHead } from "./SectionHead";

/** Snapshot — photo + name + headline + the fact grid (experience, location, …, readiness). */
export function Snapshot({ number, view }: { number: string; view: CandidateProfileView }) {
  return (
    <section className="profile-section profile-section--first" aria-labelledby="snapshot-heading">
      <SectionHead number={number} title="Candidate Snapshot" />
      <div className="profile-snapshot">
        <ProfilePhoto name={view.name} src={view.photoUrl} />
        <div className="profile-snapshot-body">
          <h1 id="snapshot-heading" className="profile-name">
            {view.name}
          </h1>
          {view.title ? <p className="profile-headline">{view.title}</p> : null}
          <dl className="profile-facts">
            {view.facts.map((fact) => (
              <div className="profile-fact" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
