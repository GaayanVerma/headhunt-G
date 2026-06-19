import Link from "next/link";
import { redirect } from "next/navigation";
import { DimensionScoreBar } from "@/components/evaluation/DimensionScoreBar";
import { RecommendationBadge } from "@/components/evaluation/RecommendationBadge";
import { ScoreRing } from "@/components/evaluation/ScoreRing";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser } from "@/lib/auth/session";
import { MarketingHero } from "./MarketingHero";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Paste the role",
    body: "Drop in a job description. Claude structures it into must-haves, domains, and seniority — no forms to fill.",
  },
  {
    n: "02",
    title: "Add candidates",
    body: "Upload a LinkedIn “Save to PDF” export or paste profile text. No scraping, ToS-clean.",
  },
  {
    n: "03",
    title: "Read the match",
    body: "Get a ranked shortlist with scores, dimensions, strengths, gaps, and a written rationale for each.",
  },
];

const DEMO_DIMENSIONS: { label: string; score: number }[] = [
  { label: "Skills", score: 92 },
  { label: "Experience", score: 84 },
  { label: "Seniority", score: 79 },
  { label: "Domain", score: 88 },
  { label: "Education", score: 71 },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/roles");

  return (
    <>
      <section className="mk-hero">
        <div className="mk-hero-copy">
          <h1>Screen every candidate like your sharpest hire would.</h1>
          <p className="mk-lede">
            HeadHunt reads a role and a candidate, then returns a defensible match —
            an overall score, five dimensions, strengths, gaps, and the reasoning
            behind the call. You stay the decision-maker.
          </p>
          <div className="mk-cta-row">
            <Link href="/login" className="btn btn--primary">
              Start screening
              <Icon name="arrowRight" />
            </Link>
            <Link href="/login" className="mk-text-link">
              Sign in
            </Link>
          </div>
        </div>
        <MarketingHero />
      </section>

      <section className="mk-section mk-steps">
        <header className="mk-section-head">
          <h2>From job description to ranked shortlist</h2>
          <p>Three steps, no setup. The slow, subjective part of screening, compressed.</p>
        </header>
        <ol className="mk-steps-grid">
          {STEPS.map((step) => (
            <li key={step.n} className="mk-step">
              <span className="mk-step-n num" aria-hidden="true">
                {step.n}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mk-section mk-anatomy">
        <div className="mk-anatomy-copy">
          <h2>Every score carries its reasoning</h2>
          <p>
            Not a black box. Each verdict shows the overall match, a breakdown
            across five dimensions, and the strengths and gaps behind the number —
            so you can trust the ranking and defend the call.
          </p>
          <ul className="mk-checklist">
            <li>
              <Icon name="check" /> Per-dimension scores, not one opaque grade
            </li>
            <li>
              <Icon name="check" /> Strengths and gaps in plain language
            </li>
            <li>
              <Icon name="check" /> A recommendation tier you can sort by
            </li>
          </ul>
        </div>

        <figure className="mk-anatomy-demo panel" aria-label="Example evaluation for a candidate">
          <div className="mk-demo-head">
            <ScoreRing score={88} label="Match" />
            <RecommendationBadge recommendation="strong_match" />
          </div>
          <div className="dims">
            {DEMO_DIMENSIONS.map((dim) => (
              <DimensionScoreBar key={dim.label} label={dim.label} score={dim.score} />
            ))}
          </div>
        </figure>
      </section>

      <section className="mk-section mk-close">
        <h2>Start screening in minutes</h2>
        <p>
          Define a role, add your candidates, and let the shortlist sort itself —
          with the reasoning attached.
        </p>
        <Link href="/login" className="btn btn--primary">
          Get started
          <Icon name="arrowRight" />
        </Link>
      </section>
    </>
  );
}
