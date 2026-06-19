# Product

## Register

product

## Users

Professional recruiters and talent teams at B2B companies, working a screening
pipeline. They arrive with a role to fill and a stack of candidates, and they
need to decide who advances. Their context is focused and repetitive: paste a
job description, add candidates (LinkedIn "Save to PDF" export or pasted profile
text — no scraping, ToS-compliant), then read AI-scored matches and make a call.

They are decision-makers, not job seekers. They live in a multi-tenant workspace
with strict per-organization data isolation, often screening many candidates
against several open roles at once. The primary job on any screen: **rank,
compare, and understand candidate–role fit quickly enough to act, with enough
rationale to defend the decision.**

## Product Purpose

HeadHunt is a recruiter's decision-support desk. A recruiter defines a role,
adds candidates, and receives a per-candidate match evaluation from Claude:
an overall score (0–100), per-dimension scores (skills, experience, seniority,
domain, education), strengths, gaps, a written rationale, and a recommendation
tier. A dashboard ranks candidates per role by match score with drill-down into
each evaluation.

It exists to compress the slowest, most subjective part of screening — reading
a candidate against a role and forming a defensible opinion — without taking the
decision away from the recruiter. Success looks like: a recruiter trusts the
ranking enough to start at the top, trusts the rationale enough to skip the
obvious nos, and never feels the tool reduced a person to an opaque number.

## Brand Personality

**Confident · Considered · Fair.**

The voice is that of a sharp, trusted advisor: precise, unhurried, and never
hype. It speaks in plain decision language, shows its reasoning, and respects
the weight of evaluating people's careers.

Emotional goals, in priority order:

- **Confident & decisive** — the recruiter feels their judgment sharpened and
  stays in control of the call. The tool informs; it never overrides.
- **Calm & premium** — quiet luxury and restraint. Screening feels considered,
  not like a conveyor belt. Premium is earned through precision, not decoration.
- **Fast & efficient** — dense, scannable signal; the recruiter gets to the top
  of the ranking and the key facts without ceremony.
- **Fair & human** — every score is explainable, with strengths and gaps in the
  open. Never a cold black-box leaderboard that feels like it's judging people.

This is a **product surface with a deliberate identity**: the editorial,
data-dense "dark luxury" direction is the intended differentiator against
commodity recruiting tools, not flavor to be sanded off. The identity serves the
task — it must never get in the way of reading data or making a decision.

## Anti-references

HeadHunt should explicitly NOT look or feel like:

- **Generic ATS dashboards** (Workday / Greenhouse-style enterprise gray) —
  cluttered, bureaucratic, form-heavy, joyless.
- **Bright SaaS templates** — purple-gradient heroes, uniform rounded cards, the
  default Tailwind/shadcn startup look. No template smell.
- **Cold AI "scoring" tools** — sterile, robotic, black-box leaderboards that
  feel like they're coldly judging people. Scores must always carry their
  reasoning.
- **Busy consumer job-boards** (LinkedIn / Indeed) — ad-dense clutter, noisy
  feeds, attention-grabbing chrome competing with the work.

## Design Principles

1. **Decision support, not decision making.** Every verdict carries its
   reasoning. Show the rationale, strengths, and gaps — never a bare number. The
   human makes the call; the interface earns their trust to do it faster.
2. **Evaluate people, not data points.** Scores are always explainable and
   transparent. Treat the candidate with the same care the recruiter would —
   fairness is a feature, not a footnote.
3. **Premium is earned, not decorated.** The luxury lives in restraint and
   precision: tabular figures, considered typography, generous-but-purposeful
   space. No ornament that doesn't serve reading or deciding.
4. **Signal first, fast.** Rankings and key facts are dense and scannable. The
   recruiter reaches the decision-relevant information immediately; ceremony and
   motion never stand between them and the data.
5. **Honest states build trust.** Loading, empty, and error states teach and
   reassure rather than dead-end. Multi-tenant reliability should feel calm and
   certain, never anxious.

## Accessibility & Inclusion

Target: **WCAG 2.2 AA.**

- Body text meets ≥4.5:1 contrast; large text ≥3:1. On the dark ground, watch
  tertiary text and muted labels — bump toward the ink end of the ramp rather
  than shipping elegant-but-unreadable gray.
- Full keyboard operability with visible focus states (focus ring already
  defined); skip-to-content link present.
- `prefers-reduced-motion` honored with crossfade/instant fallbacks for every
  animation.
- **Color is never the only signal.** Recommendation tiers and score thresholds
  use reserved signal colors — these must always pair with text and/or shape so
  color-blind users get the same information. Never rely on hue alone for a
  verdict.
