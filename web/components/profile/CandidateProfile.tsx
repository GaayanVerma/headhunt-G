import Link from "next/link";
import type { ReactNode } from "react";
import { AccessGuard } from "@/components/auth/AccessGuard";
import { Permission } from "@/lib/auth/permissions";
import type { CandidateProfileView } from "@/lib/domain/profile";
import { CandidateNarrative } from "./CandidateNarrative";
import { CareerJourney } from "./CareerJourney";
import { DecisionBar, DecisionReadOnly } from "./DecisionBar";
import { ExternalProof } from "./ExternalProof";
import { ProfileSidebar } from "./ProfileSidebar";
import { SkillsWork } from "./SkillsWork";
import { Snapshot } from "./Snapshot";
import { StartupReadiness } from "./StartupReadiness";

/**
 * The Candidate Profile screen (Figma 1:477) — a left "external sources" rail
 * plus the numbered fidelity report. Sections that have no data are omitted and
 * the §0n indices stay contiguous (numbered for THIS report, a reading aid —
 * not fixed identifiers).
 */
export function CandidateProfile({
  view,
  backHref,
  editHref,
  evaluationId,
}: {
  view: CandidateProfileView;
  backHref: string;
  editHref?: string;
  evaluationId: string;
}) {
  const sections: ReactNode[] = [];
  const next = () => String(sections.length + 1).padStart(2, "0");

  sections.push(<Snapshot key="snapshot" number={next()} view={view} />);
  if (view.journey.length > 0) {
    sections.push(<CareerJourney key="journey" number={next()} journey={view.journey} />);
  }
  if (view.skillCategories.length > 0 || view.projects.length > 0 || view.resume) {
    sections.push(
      <SkillsWork
        key="skills"
        number={next()}
        skillCategories={view.skillCategories}
        projects={view.projects}
        resume={view.resume}
      />,
    );
  }
  if (view.narrative) {
    sections.push(
      <CandidateNarrative key="narrative" number={next()} narrative={view.narrative} />,
    );
  }
  if (view.readiness.dimensions.length > 0) {
    sections.push(
      <StartupReadiness
        key="readiness"
        number={next()}
        overall={view.readiness.overall}
        dimensions={view.readiness.dimensions}
      />,
    );
  }
  sections.push(<ExternalProof key="proof" number={next()} sources={view.externalSources} />);
  const decisionNumber = next();
  sections.push(
    <AccessGuard
      key="decision"
      require={Permission.EvaluationDecide}
      fallback={
        <DecisionReadOnly number={decisionNumber} name={view.name} value={view.decision} />
      }
    >
      <DecisionBar
        number={decisionNumber}
        evaluationId={evaluationId}
        name={view.name}
        initial={view.decision}
      />
    </AccessGuard>,
  );

  return (
    <div className="profile">
      <div className="profile-toprow">
        <Link href={backHref} className="profile-back">
          ← Back to shortlist
        </Link>
        {editHref ? (
          <Link href={editHref} className="profile-back profile-edit">
            Edit candidate →
          </Link>
        ) : null}
      </div>

      <div className="profile-grid">
        <ProfileSidebar sources={view.externalSources} />
        <div className="profile-content">{sections}</div>
      </div>
    </div>
  );
}
