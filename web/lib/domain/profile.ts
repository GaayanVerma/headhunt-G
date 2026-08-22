/**
 * The view model for the Candidate Profile screen (Figma 1:477, the 01–07
 * "fidelity report"). The page renders entirely from a `CandidateProfileView`,
 * which decouples the layout from the persistence shape: today it is assembled
 * by a bridge over the current evaluation/candidate rows (see
 * `web/lib/profile/buildProfileView.ts`); the data/AI phase replaces that bridge
 * with genuinely AI-generated fields without touching the components.
 */

/** Career-journey tag kinds — each maps to a Figma legend color. */
export const JOURNEY_TAGS = ["promotion", "transition", "function", "pivot"] as const;
export type JourneyTagKind = (typeof JOURNEY_TAGS)[number];

export interface JourneyTag {
  kind: JourneyTagKind;
  /** e.g. "Promotion", "Stage transition". Paired with a glyph in the UI. */
  label: string;
}

/** One card in the left-to-right career timeline (§02). */
export interface JourneyEntry {
  period: string; // "2015 — 2019"
  org: string; // "BITS Pilani" / "CRED"
  role: string; // "B.E ISE" / "Senior Backend Engineer"
  context?: string; // "Education" / "Public" / "Series F"
  tag?: JourneyTag; // promotion / transition badge (optional)
  note?: string; // "Into high-growth consumer"
}

/** A labelled group of skill chips (§03). */
export interface SkillCategory {
  label: string; // "Programming Languages"
  skills: string[];
}

/**
 * Provenance for auto-derived project/external-source rows — lets the UI show
 * an "extracted from GitHub" style badge instead of presenting derived data
 * as if a human curated it. `manual` (or unset) means no badge.
 */
export const SOURCE_TYPES = ["github_repo", "resume_link", "manual"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

/** A proof-of-work project card (§03). */
export interface ProjectEntry {
  name: string;
  kind?: string; // "Internal" / "GitHub"
  summary: string;
  tech: string[];
  href?: string; // when present, renders a "View project ↗" link
  sourceType?: SourceType;
}

/** A downloadable/previewable résumé (§03). */
export interface ResumeRef {
  filename: string;
  href?: string;
}

/** An independently verifiable external link (§06 cards + sidebar). */
export interface ExternalSource {
  category: string; // "GitHub" / "Medium" / "Research" / "LinkedIn"
  label: string; // "github.com/nehakapoor" / article title
  href: string;
  subtitle?: string; // "k8s-cost-insights" / "Conference talk"
  sourceType?: SourceType;
}

/** The four startup-readiness dimensions (§05). */
export const READINESS_DIMENSIONS = [
  "ownership",
  "ambition",
  "execution",
  "learnability",
] as const;
export type ReadinessKey = (typeof READINESS_DIMENSIONS)[number];

export const READINESS_TITLES: Record<ReadinessKey, string> = {
  ownership: "Ownership & Proactivity",
  ambition: "Ambition / Hunger / Drive",
  execution: "Execution & Growth Velocity",
  learnability: "Learnability & Adaptability",
};

export interface ReadinessDimension {
  key: ReadinessKey;
  title: string;
  score: number; // 0–100
  band: string; // "Low" | "Med" | "High" | "Exceptional" (provided, not just derived)
  summary: string;
  evidence: string[];
}

export interface SnapshotFact {
  label: string; // "Experience"
  value: string; // "5 yrs 8 mo"
}

export type DecisionChoice = "interested" | "not_interested";

/** Everything the Candidate Profile screen needs to render. */
export interface CandidateProfileView {
  name: string;
  /** Headline, e.g. "Senior Backend Engineer · CRED". */
  title?: string;
  photoUrl?: string;
  facts: SnapshotFact[];
  journey: JourneyEntry[];
  skillCategories: SkillCategory[];
  projects: ProjectEntry[];
  resume?: ResumeRef;
  narrative?: { body: string; caption?: string };
  readiness: { overall: number; dimensions: ReadinessDimension[] };
  externalSources: ExternalSource[];
  decision?: DecisionChoice | null;
}

export function overallReadinessScore(scores: readonly number[]): number {
  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
}

/** Readiness band thresholds (Low · Med · High · Exceptional) from a 0–100 score. */
export function readinessBand(score: number): string {
  if (score < 40) return "Low";
  if (score < 60) return "Med";
  if (score < 85) return "High";
  return "Exceptional";
}

/** First name, for "Would you interview {name}?" in the decision bar. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
