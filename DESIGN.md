---
name: HeadHunt Fidelity
description: Founder-facing candidate intelligence — light, editorial, evidence-first.
colors:
  ink: "#0a0a0a"
  ground: "#ffffff"
  muted: "#6b6b6b"
  line: "#0000001a"
  line-input: "#00000026"
  green: "#16653a"
  amber: "#9a6a00"
  placeholder: "#0a0a0a80"
  ink-on-dark: "#ffffff"
  faint-on-dark: "#ffffff80"
  muted-on-dark: "#ffffff99"
  footer-on-dark: "#ffffff59"
typography:
  display:
    fontFamily: "Barlow Condensed, 'Arial Narrow', sans-serif"
    fontSize: "clamp(3rem, 1.5rem + 6vw, 5.5rem)"
    fontWeight: 700
    lineHeight: 0.88
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Barlow Condensed, 'Arial Narrow', sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0"
  body:
    fontFamily: "DM Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0"
  label:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.18em"
  numeral:
    fontFamily: "Barlow Condensed, 'Arial Narrow', sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0"
rounded:
  none: "0"
  sm: "2px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.none}"
    padding: "14px 24px"
  button-outline:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 14px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "13px 17px"
  status-pill-ready:
    textColor: "{colors.green}"
    rounded: "{rounded.none}"
    padding: "5px 9px"
  status-pill-evaluating:
    textColor: "{colors.amber}"
    rounded: "{rounded.none}"
    padding: "5px 9px"
  chip:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "5px 10px"
---

# Design System: HeadHunt Fidelity

> Values are the exact Figma spec (hex / hex8). This system uses hex rather than
> OKLCH on purpose: the Figma file is the source of truth and exact match is the
> priority. It **replaces** the prior dark-luxury system entirely.

## 1. Overview

**Creative North Star: "The Fidelity Report"**

HeadHunt Fidelity is a founder's evidence-backed candidate dossier rendered as an
interface. The feel is an **intelligence report** — white paper, near-black ink, a
heavy condensed-gothic masthead, monospaced field labels, numbered sections, and
hairline rules. Nothing is decorated; structure comes from type scale, numbering, and
ruled separators. The two saturated colors — a forest green and an ochre amber — are
**status and signal only** (shortlist-ready, evaluating, readiness scores). Dark
near-black panels appear at the two emphatic moments: the auth hero and the decision.

The system is fast and scannable by design — the product's whole promise is
"understand a candidate in three minutes." Density serves that: dense meta rows,
numbered lists, evidence bullets, a photo to anchor each person.

This system explicitly rejects the **generic ATS dashboard**, the **bright SaaS
template**, the **cold AI scoring black box** (every score shows its evidence), and the
**busy job-board**. It also retires the previous dark-luxury direction.

**Key Characteristics:**

- White ground, near-black ink; flat and ruled, never shadowed.
- Heavy condensed-gothic display (Barlow Condensed), UPPERCASE, line-height ~0.88.
- Monospace (DM Mono) for every label, eyebrow, meta, and status — tracked, uppercase.
- Square corners everywhere — buttons, inputs, pills, chips.
- Green + amber as status/score signals only; near-black panels for emphasis.
- Numbered gutters and sections (01, 02 …) as a deliberate reading system.
- Photo-rich: real candidate faces (with initials fallback).

## 2. Colors

A near-monochrome report palette with two strictly-quarantined signal colors. Values
are exact hex; alpha values use 8-digit hex.

### Primary (ink & ground)

- **Ink** (`#0a0a0a`): All primary text, the wordmark, solid buttons, dark emphasis
  panels (auth hero, decision bar).
- **Ground** (`#ffffff`): The page. Pure white, no tint.
- **Muted** (`#6b6b6b`): Secondary text — eyebrows, meta, descriptions, the "Fidelity"
  half of the wordmark. ≈5.1:1 on white; secondary copy only.

### Signal (status & scores — never decoration)

- **Green** (`#16653a`): Positive state — "Shortlist ready" status, readiness score
  numbers and bar fills, promotion tags. ≈7.5:1 on white.
- **Amber** (`#9a6a00`): In-progress state — "Evaluating" status, pending counts.
  ≈4.7:1 on white — at the AA floor; never render below 10px and always with a label.

### Journey tags (Candidate Profile §02 only)

The career-journey legend is the one sanctioned **four-color** set — each tag kind has
a fixed hue, carried by a 10px dot + a tracked mono label (never color alone):

- **Promotion** — green `#16653a`
- **Stage transition** — ink `#0a0a0a`
- **Function change** — amber `#9a6a00`
- **Industry pivot** — violet `#7c3aed` (the only place violet appears in the system)

These are quarantined to the timeline; they never bleed into the rest of the UI.

### Lines & fills

- **Line** (`#0000001a`, rgba 0,0,0,.10): Hairline separators between list rows and
  sections, header underline.
- **Input line** (`#00000026`, rgba 0,0,0,.15): Field borders at rest.
- **Placeholder** (`#0a0a0a80`): Input placeholder text.

### On dark (#0a0a0a panels)

- **Ink-on-dark** (`#ffffff`), **Muted-on-dark** (`#ffffff99`, .60) for body,
  **Faint-on-dark** (`#ffffff80`, .50) for kickers, **Footer-on-dark** (`#ffffff59`,
  .35) for footnotes.

### Named Rules

**The Quarantine Rule.** Saturated color appears ONLY as status, readiness score, or
journey tag. Green/amber outside "ready/positive" / "in progress" is a bug; the
four-color journey legend (green · ink · amber · violet) lives *only* in the §02
timeline. Everything else is ink, muted, white, and rules.

**The No-Tint Rule.** The ground is pure `#ffffff` and ink is `#0a0a0a`. No warm/cool
tinting, no off-white "for warmth." The report reads as paper and ink.

## 3. Typography

**Display Font:** Barlow Condensed (fallback: 'Arial Narrow', sans-serif)
**Body Font:** DM Sans (fallback: system-ui, sans-serif)
**Label / Meta Font:** DM Mono (fallback: ui-monospace, monospace)

**Character:** A masthead pairing on a hard contrast axis — a heavy *condensed* gothic
for display (industrial, declarative, always UPPERCASE) against a neutral humanist
sans for reading, with a monospace carrying every label and number-adjacent meta. The
mono labels are the signature: they make the UI read like a typed field report.

### Hierarchy (exact)

- **Hero Display** (Barlow Condensed 700, `88px`/lh `0.88`, uppercase): Auth hero
  ("Understand a candidate in 3 minutes"). Responsive via `clamp`.
- **Page Display** (Barlow Condensed 700, `80px`/lh `0.88`, uppercase): Page title
  ("Your Roles"); "Create a Role" ≈`64px`; "Log in" `56px`/lh `49.28px`.
- **Heading** (Barlow Condensed 700, `32px`/lh `1.0`, uppercase): Role titles in the
  list, candidate name, the 01–07 section titles.
- **Numeral** (Barlow Condensed 700): Role counts `40px`, the `→` arrow `28px`,
  readiness scores (large).
- **Body** (DM Sans 400, `16px`/lh `1.6`; compact `15px`/lh `1.5`): Descriptions,
  narrative, paragraphs. Cap prose at ~68ch.
- **Eyebrow / Kicker** (DM Mono 400, `12px`, tracking `3px`, UPPERCASE): "Welcome
  back, Founder", "New Role", section context.
- **Field Label** (DM Mono 500, `11px`, tracking `1.2px`, UPPERCASE): Form labels,
  category labels ("Programming Languages").
- **Meta** (DM Mono 400, `11px`, tracking `1px`, UPPERCASE): "Remote · Created
  2026-06-18", source labels.
- **Micro / Status** (DM Mono 400, `10px`, tracking `1.2px`, UPPERCASE): Status pills,
  count labels ("Shortlisted").
- **Button** (DM Sans 700, `13px`, tracking `1.4px`, UPPERCASE): All solid buttons.

### Named Rules

**The Masthead Rule.** Display is always Barlow Condensed, UPPERCASE, line-height
~0.88. It never sets body, labels, or data values other than large figures.

**The Typed-Label Rule.** Every label, eyebrow, meta, and status is DM Mono, uppercase,
tracked. Labels are never set in the sans or the display face.

## 4. Elevation

**Flat by doctrine — no shadows.** Depth and structure come from the type scale,
numbered gutters, and hairline rules (`#0000001a`). The only "elevation" is tonal
inversion: solid near-black (`#0a0a0a`) panels mark the two emphatic moments — the
auth hero (left half) and the decision bar at the foot of a candidate profile.

### Named Rules

**The Paper Rule.** Surfaces are flat paper. If a card needs separation, use a hairline
rule or whitespace — never a drop shadow, never a glass blur.

## 5. Components

The component voice is **precise and report-like**: square, ruled, mono-labeled,
nothing rounded or soft. Every interactive element carries default, hover, focus-
visible, active, and disabled states.

### App header (AppShell)

- Wordmark **HEADHUNT** ink + **FIDELITY** muted (Barlow Condensed Bold ~20px,
  uppercase, tracking -0.5px). Nav links "Roles / Create Role" (DM Sans, active = ink,
  rest muted). Right: "Founder / Your Startup" (DM Mono, two lines, muted) + a square
  **outlined "Log out"** button. Header sits on a bottom hairline.

### Buttons

- **Primary:** solid `#0a0a0a`, white text, DM Sans 700 `13px` tracking `1.4px`
  UPPERCASE, padding `14px 24px`, **square** (radius 0). Often suffixed with `→` or
  prefixed `+`. Hover: subtle lift via background to a slightly lighter ink / underline
  of the arrow — keep it quiet.
- **Outline (Log out):** white bg, 1px ink border, ink text, square, compact.

### Status pills

- 1px border + same-color text, DM Mono `10px` tracking `1.2px` UPPERCASE, padding
  `5px 9px`, **square**. **Ready** = green `#16653a`; **Evaluating** = amber `#9a6a00`.
  Pills state the word; color reinforces, never replaces it.

### Chips (skills / tags)

- White bg, 1px line border, ink text, DM Sans small, square, padding `5px 10px`.
  Grouped under DM Mono category labels (Programming Languages, Frameworks, …).

### Inputs / Fields

- 1px `#00000026` border, white bg, ink text DM Sans `15px`, placeholder `#0a0a0a80`,
  padding `13px 17px`, **square**, label above in DM Mono `11px` tracking `1.2px`.
- **Focus:** border darkens to ink `#0a0a0a` plus a visible focus ring (a11y). **Error:**
  border + message in a negative tone. (Negative/red tone to be finalized when a
  rejecting state first appears; default to a desaturated red — flagged.)

### Tab group (Create Role: Job URL / PDF Upload / Text Description)

- DM Sans items on a hairline baseline; active = ink text + 2px ink underline; inactive
  = muted, no underline. Switching reveals the matching input below.

### Numbered list row (Roles)

- Left gutter index `01/02…` (DM Mono `12px` muted). Title (Barlow Condensed `32px`) +
  status pill, description (DM Sans `15px` muted), meta row (DM Mono `11px`). Right
  cluster: large count numeral (Barlow Condensed `40px`) + label (DM Mono `10px`) + `→`.
  Full-width hairline `border-bottom`; the whole row is the link to the shortlist.

### Candidate card (Shortlist)

- 3-up grid. Photo on top (real face; initials fallback), name (Barlow Condensed),
  title (DM Mono), short blurb (DM Sans muted), "VIEW PROFILE →" link. Flat, hairline
  or whitespace separation — no shadow.

### Candidate Profile layout (Figma 1:477)

- Two columns inside the content frame: a fixed **260px left rail** (the "External
  Sources" list, top-aligned) + a **48px gutter** + the **908px report column** that
  stacks the numbered sections. The rail is empty below the snapshot by design.
- **Numbered sections** are contiguous (01, 02 …): a section with no data is omitted
  and the indices renumber — they are a reading aid for *this* report, not fixed IDs.
  Each section after the snapshot opens with a hairline top rule.
- **Section head:** a DM Mono index in the left gutter (aligned to the report column's
  left edge) + a Barlow Condensed uppercase title indented past it; optional mono lede.

### Career-journey timeline (Candidate Profile §02)

- Left-to-right cards (oldest → newest), 1px-ruled, joined by display-face `→` arrows.
  Each card: mono period, Barlow org, body role, mono context tag. Cards marking a
  transition add a hairline + a square mono **tag chip** (glyph + label in the tag-kind
  color) and a one-line note. A four-dot legend keys the tag colors (see Journey tags).

### Readiness signal (Candidate Profile §05)

- Per-dimension block: title (Barlow Condensed) + score `NN/100` (green), a low/med/
  high/exceptional **bar** (green fill on a light track), a one-line description, and a
  DM Mono "SUPPORTING EVIDENCE" list of dashed bullets. Overall readiness score sits at
  the section head.

### Decision bar (Candidate Profile §07)

- Full-width near-black `#0a0a0a` panel: "MAKE A CALL" kicker + "Would you interview
  NAME?" (display, white) + two buttons — **Interested in interviewing** (light/solid)
  and **Not interested** (outlined on dark). One decision, unmistakable.

## 6. Do's and Don'ts

### Do:

- **Do** keep green and amber to status, readiness scores, and journey tags only — the
  Quarantine Rule.
- **Do** set every label, eyebrow, meta, and status in DM Mono, uppercase, tracked —
  the Typed-Label Rule.
- **Do** keep the ground pure white and ink near-black; structure with hairlines and
  numbering, not shadows — the Paper Rule.
- **Do** pair every score with its number, its bar, and a word; link every claim to
  evidence or an external source.
- **Do** keep corners square and buttons solid-ink; honor `prefers-reduced-motion`.
- **Do** give every candidate photo meaningful `alt`, with an initials fallback.

### Don't:

- **Don't** drift toward a **generic ATS dashboard**, a **bright SaaS template**
  (gradients, rounded cards, shadcn defaults), a **cold AI scoring black box**, or a
  **busy job-board**.
- **Don't** reintroduce the retired **dark-luxury** look (Fraunces serif, brass, felt).
- **Don't** round corners, add drop shadows, or use glassmorphism.
- **Don't** use gradient text, side-stripe borders, or color as the only signal.
- **Don't** tint the ground or ink; no off-white "warmth."
- **Don't** set labels or meta in the display or body face — mono only.
