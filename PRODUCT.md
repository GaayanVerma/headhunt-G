# Product

## Register

product

## Users

**Startup founders and early team leads hiring for their own company** — not agency
recruiters. They are time-poor, hiring for high-leverage early roles, and need to
judge a candidate's *startup readiness* (ownership, drive, execution, learnability),
not just résumé keywords. The recurring context: a founder between meetings opens a
role, scans a vetted shortlist, reads one candidate's full profile, and decides
whether to interview. The product's promise — **"understand a candidate in three
minutes."**

The workspace is per-startup ("Your Startup"), signed in as the founder. The primary
job on any screen: **get to a confident, defensible interview/no decision per
candidate as fast as the evidence allows.**

## Product Purpose

HeadHunt **Fidelity** is founder-facing candidate intelligence. A founder creates a
role (paste a job-posting URL, upload a PDF, or paste text); HeadHunt returns a
**shortlist of vetted candidates**, each with a full intelligence profile:

- a **snapshot** (photo, title, experience, location, education, readiness score),
- a **career journey** (promotions, stage transitions, pivots, with evidence),
- **proof of work** (categorized skills, projects, resume),
- an AI **candidate narrative** (executive summary),
- **startup-readiness** signals — Ownership & Proactivity, Ambition / Hunger / Drive,
  Execution & Growth Velocity, Learnability & Adaptability — each scored 0–100 with
  **supporting evidence**,
- **external proof** (GitHub, Medium, research, LinkedIn — independently verifiable).

The founder makes one call per candidate: **Interested in interviewing** or **Not
interested.** Success = the founder trusts the shortlist enough to act in minutes,
and never feels the product reduced a person to a keyword match.

## Brand Personality

**Sharp · Substantiated · Fast.**

The voice is a trusted analyst's brief: confident, plain-spoken, and never hype —
every claim is sourced. It reads like an intelligence *report*, not a sales page or a
dashboard. Emotional goals, in priority order:

- **Confident & decisive** — the founder feels equipped to make the call; the product
  informs, the human decides.
- **Evidence-first** — nothing is asserted without proof a click away. Trust is earned
  by showing the work.
- **Fast** — dense, scannable, numbered. The decision-relevant signal is reachable in
  seconds; "three minutes" is the whole bet.
- **Fair & human** — rich, contextual profiles (career arc, narrative, a real face);
  never a faceless leaderboard.

This is a **deliberate identity**: an editorial, industrial-precise "fidelity report"
aesthetic. It is the differentiator against commodity recruiting tools and must serve
the decision, never decorate it.

> **Direction note:** This supersedes the earlier dark-luxury "lamplight on felt"
> direction, which is retired. HeadHunt Fidelity is light, editorial, and
> founder-facing.

## Anti-references

HeadHunt Fidelity should explicitly NOT look or feel like:

- **Generic ATS dashboards** (Workday / Greenhouse) — cluttered, bureaucratic,
  form-heavy.
- **Bright SaaS templates** — purple gradients, uniform rounded cards, the default
  Tailwind/shadcn startup look.
- **Cold AI "scoring" black boxes** — a leaderboard that judges people without showing
  why. Every score carries its evidence.
- **Busy consumer job-boards** (LinkedIn / Indeed) — noisy feeds, ad-dense chrome.
- **The retired dark-luxury direction** — this product is light and report-like, not a
  dim premium desk.

## Design Principles

1. **Evidence first.** Every score, signal, and claim links to proof — supporting-
   evidence bullets and external sources. A number without its reasoning is a bug.
2. **Understand in three minutes.** Ruthless hierarchy and scannability; the founder
   reaches the decision-relevant facts fast. Numbered sections are a reading aid, not
   decoration.
3. **Editorial fidelity.** Treat each candidate like a researched field report —
   typographic, numbered, sourced; flat and precise, never ornamented. Depth comes
   from type and rules, not shadows.
4. **The founder decides.** The product equips one clear call per candidate
   (interview / not). It never auto-rejects or hides its reasoning.
5. **Fair and human.** Profiles are contextual and whole — career arc, narrative, a
   real face. People are evaluated with care, not reduced to a match percentage.

## Accessibility & Inclusion

Target: **WCAG 2.2 AA.**

- Light theme: body ink `#0a0a0a` on `#ffffff` ground (very high contrast). Muted text
  `#6b6b6b` on white ≈ 5.1:1 — passes AA; keep it for genuinely secondary copy only.
- **Status / accent colors carry text, never color alone.** Green `#16653a`
  (shortlist-ready / positive ≈ 7.5:1) and amber `#9a6a00` (evaluating ≈ 4.7:1, near
  the AA floor — never shrink it below label size). Readiness scores always pair the
  number, the bar, and a word.
- Full keyboard operability with visible focus states; skip-to-content link.
- `prefers-reduced-motion` honored with instant/crossfade fallbacks for every
  animation.
- Candidate photos always carry meaningful `alt`; a non-photo fallback (initials)
  exists for candidates without an available image.
