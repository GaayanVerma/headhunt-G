---
name: HeadHunt
description: A recruiter's decision-support desk — editorial dark-luxury for candidate evaluation.
colors:
  lamplight-gold: "oklch(80% 0.13 84)"
  lamplight-gold-hover: "oklch(85% 0.13 84)"
  lamplight-ink: "oklch(20% 0.04 84)"
  felt: "oklch(15% 0.012 264)"
  felt-raised: "oklch(18.5% 0.014 264)"
  felt-panel: "oklch(22% 0.016 264)"
  felt-inset: "oklch(26% 0.018 264)"
  hairline: "oklch(30% 0.018 264)"
  hairline-strong: "oklch(40% 0.02 264)"
  ink: "oklch(96% 0.004 264)"
  ink-muted: "oklch(72% 0.012 264)"
  ink-faint: "oklch(66% 0.014 264)"
  rec-strong: "oklch(78% 0.17 152)"
  rec-possible: "oklch(82% 0.15 96)"
  rec-weak: "oklch(76% 0.16 56)"
  rec-not: "oklch(66% 0.19 26)"
  atmosphere-brass: "oklch(80% 0.13 84 / 0.06)"
  atmosphere-indigo: "oklch(60% 0.1 264 / 0.08)"
typography:
  display:
    fontFamily: "Fraunces, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.6rem, 1.6rem + 4.5vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.9rem, 1.4rem + 2vw, 2.8rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.1rem, 1rem + 0.5vw, 1.3rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "clamp(0.92rem, 0.88rem + 0.2vw, 1rem)"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "clamp(0.7rem, 0.66rem + 0.2vw, 0.75rem)"
    fontWeight: 400
    lineHeight: 1.32
    letterSpacing: "0.16em"
  data:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "clamp(1.4rem, 1.15rem + 1vw, 1.9rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.01em"
rounded:
  sm: "0.375rem"
  md: "0.625rem"
  lg: "1rem"
  full: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.25rem"
  "6": "1.5rem"
  "8": "2rem"
  "10": "2.5rem"
  "12": "3rem"
components:
  button-primary:
    backgroundColor: "{colors.lamplight-gold}"
    textColor: "{colors.lamplight-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    padding: "0.75rem 1.25rem"
  button-primary-hover:
    backgroundColor: "{colors.lamplight-gold-hover}"
    textColor: "{colors.lamplight-ink}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0.75rem 1.25rem"
  input:
    backgroundColor: "{colors.felt-panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem"
  chip:
    backgroundColor: "{colors.felt-raised}"
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.75rem"
  panel:
    backgroundColor: "{colors.felt-raised}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  role-card:
    backgroundColor: "{colors.felt-raised}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  rec-badge-strong:
    textColor: "{colors.rec-strong}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.75rem"
---

# Design System: HeadHunt

## 1. Overview

**Creative North Star: "The Appraiser's Loupe"**

HeadHunt is a precision instrument for judging worth — fairly, confidently, and
with the unhurried care of an expert. The interface is a pool of lamplight on
dark felt: a warm near-black ground that recedes, off-white text that reads like
ink on a page, and a single brass-gold accent that lands only where attention
should. Candidate data is treated the way a jeweler treats a stone under a
loupe — held up to focused light, read in exact figures, weighed before a verdict.

The system is **editorial and data-dense at once**. A serif display face
(Fraunces) carries titles and the big evaluation figures with the authority of a
printed feature; a clean sans (Geist) does the work of body and UI; a monospace
(Geist Mono) renders every meaningful number in tabular, lining figures so
columns of scores line up like a ledger. Depth comes from stacked tonal surfaces,
not from drop shadows or glass. Motion is reserved and meaningful — a score ring
fills, a dimension bar grows — never decorative choreography.

This system explicitly rejects four things. It is **not a generic ATS dashboard**
(Workday/Greenhouse enterprise gray, cluttered and bureaucratic). It is **not a
bright SaaS template** (purple gradients, uniform rounded cards, the default
Tailwind/shadcn look). It is **not a cold AI scoring tool** (a sterile black-box
leaderboard that feels like it is coldly judging people — here every score carries
its reasoning). And it is **not a busy consumer job-board** (LinkedIn/Indeed
clutter and noisy chrome). The luxury is earned through restraint and precision,
never decoration.

**Key Characteristics:**

- Warm near-black "felt" ground with off-white ink; the page recedes so data leads.
- One brass-gold accent, used sparingly for action, selection, focus, and emphasis.
- Serif display + sans body + mono data — a three-voice pairing on a contrast axis.
- Tabular, lining numerals everywhere a number carries meaning.
- Tonal layering for depth; shadows appear only as a response to state.
- Reserved, meaningful motion (value reveals, state feedback) — never page choreography.
- A reserved signal palette (green→amber→orange→red) that is *only* for verdicts.

## 2. Colors: The Lamplight Palette

A warm, low-key dark foundation lit by a single brass accent, with a strictly
quarantined signal palette for verdicts. Everything is authored in OKLCH; the
frontmatter values above are canonical.

### Primary

- **Lamplight Gold** (`oklch(80% 0.13 84)`): The one luxe accent. Used for primary
  buttons, the brand mark, links, focus rings, the current/top-rank indicator, the
  page kicker, and the rationale drop-cap. Its rarity is the entire point — it
  reads as "attention here," so it must stay scarce. Hover lifts to
  `oklch(85% 0.13 84)`. Text on gold uses **Lamplight Ink** (`oklch(20% 0.04 84)`),
  a deep warm brown-black, never pure black.

### Secondary (signal palette — verdicts only)

These four carry recommendation tiers and score thresholds. They are forbidden
everywhere else. Scores reuse three of them: **high** = Recommend Strong,
**mid** = Possible, **low** = Not. Each must always pair with text and/or a shape,
never communicate by hue alone.

- **Recommend Strong / Score High** (`oklch(78% 0.17 152)` — green): Strong match;
  top-tier score; the "strengths" column heading.
- **Possible / Score Mid** (`oklch(82% 0.15 96)` — chartreuse-amber): A maybe;
  mid-tier score.
- **Weak / Gaps** (`oklch(76% 0.16 56)` — amber-orange): Weak match; the "gaps"
  column heading.
- **Not a Match / Score Low** (`oklch(66% 0.19 26)` — red): Reject tier; low score;
  error and field-validation states.

### Neutral

- **Ink** (`oklch(96% 0.004 264)`): Primary text — off-white, never pure white.
- **Ink Muted** (`oklch(72% 0.012 264)`): Secondary text, ledes, labels, body on panels.
- **Ink Faint** (`oklch(66% 0.014 264)`): Tertiary text — metadata, placeholders,
  column heads, captions. Tuned to clear 4.5:1 on every felt surface (bg→inset);
  still the most de-emphasized text tier, so reserve it for genuinely secondary copy.
- **Dark Felt** (`oklch(15% 0.012 264)`): The body ground — a warm near-black the
  whole product rests on.
- **Felt Raised** (`oklch(18.5% 0.014 264)`): Cards, panels, the first surface up.
- **Felt Panel** (`oklch(22% 0.016 264)`): Inputs, table-head and hovered rows.
- **Felt Inset** (`oklch(26% 0.018 264)`): Track backgrounds (bars, rings, sparklines).
- **Hairline** (`oklch(30% 0.018 264)`): Default 1px borders and dividers.
- **Hairline Strong** (`oklch(40% 0.02 264)`): Emphasized borders, ghost-button
  stroke, hover-state borders.

### Atmosphere

Two ultra-low-alpha radial stops paint the ambient aurora on a fixed
`body::before` layer (never `background-attachment: fixed`). Decoration only —
never place text or UI directly on them, and never raise their alpha enough to
compete with content.

- **Aurora Brass** (`oklch(80% 0.13 84 / 0.06)`): Lamplight Gold at 6% alpha — a
  warm glow anchored top-left.
- **Aurora Indigo** (`oklch(60% 0.1 264 / 0.08)`): A cool indigo in the felt hue
  family (264) at 8% alpha, balancing the warmth from the top-right.

### Named Rules

**The Lamplight Rule.** The brass accent appears on ≤10% of any screen. It marks
action, selection, focus, and the single most important figure — nothing else. If
gold is being used to decorate, remove it.

**The Quarantine Rule.** The signal palette (green/amber/orange/red) is reserved
exclusively for recommendation tiers, score thresholds, and validation/error
state. Never use a signal color for chrome, decoration, or a non-verdict
highlight. A red that doesn't mean "reject" or "error" is a bug.

## 3. Typography

**Display Font:** Fraunces (fallback: Georgia, "Times New Roman", serif)
**Body / UI Font:** Geist (fallback: system-ui, sans-serif)
**Data / Label Font:** Geist Mono (fallback: ui-monospace, monospace)

**Character:** A three-voice system paired on a real contrast axis — a
high-contrast editorial serif for authority, a neutral geometric-humanist sans for
the working UI, and a monospace for figures. The serif gives the product its
"printed dossier" gravity; the mono gives its numbers the exactness of an
instrument readout. Display headings are set tight (line-height 1.08, tracking
−0.02em) and balanced with `text-wrap: balance`.

### Hierarchy

- **Display** (Fraunces 600, `clamp(2.6rem→4.5rem)`, lh 1): The single hero figure —
  the score inside the evaluation ring, the empty-state mark. One per view.
- **Headline** (Fraunces 500, `clamp(1.9rem→2.8rem)`, lh 1.08): Page titles (`.page-title`).
- **Title** (Fraunces 500, `clamp(1.1rem→1.3rem)`): Card and section headings, the
  brand wordmark, the rank position number.
- **Body** (Geist 400, `clamp(0.92rem→1rem)`, lh 1.6): Prose, ledes, descriptions.
  Cap measure at **68ch** (`--measure`); the rationale runs to this width.
- **Label** (Geist Mono 400, `clamp(0.7rem→0.75rem)`, tracking 0.16em, UPPERCASE):
  The page kicker, table column heads, strengths/gaps headers, ring sub-label.
- **Data** (Geist Mono 600, tabular + lining numerals): Every meaningful number —
  scores, counts, percentages. Applied via the `.num` utility.

### Named Rules

**The Tabular Truth Rule.** Every number that carries meaning is set in Geist Mono
with `font-variant-numeric: tabular-nums lining-nums`. Scores, counts, and
percentages must align in columns. Numbers never render in the serif or the sans.

**The One Kicker Rule.** The mono uppercase brass kicker (`.page-eyebrow`) appears
**once per page**, in the page head — never repeated above every section. It is a
deliberate masthead device, not section scaffolding.

## 4. Elevation

Depth is built primarily from **tonal layering**, not shadows. The four felt
surfaces (`felt` → `felt-raised` → `felt-panel` → `felt-inset`) stack to signal
hierarchy; a 1px hairline border defines most edges. Shadows are soft, low-key,
and reserved almost entirely for **state and floating chrome** — a card lifting on
hover, a toast hovering above content. The sticky app header is the one sanctioned
use of `backdrop-filter` blur, as translucent chrome over scrolling content (not
as decorative glass).

### Shadow Vocabulary

- **Resting** (`box-shadow: 0 1px 2px oklch(0% 0 0 / 0.4)`): The faint seat under a
  card at rest.
- **Lifted** (`box-shadow: 0 8px 30px oklch(0% 0 0 / 0.45)`): Hover/active lift on
  cards; the floating toast.
- **Accent Glow** (`box-shadow: 0 0 0 1px oklch(80% 0.13 84 / 0.25), 0 12px 40px oklch(0% 0 0 / 0.5)`):
  Reserved emphasis halo for an accent-highlighted surface.

### Named Rules

**The Felt-Layer Rule.** Build depth by stepping up the felt surface scale and
adding a hairline, not by stacking shadows. A shadow at rest should be barely
perceptible; visible elevation is a response to state (hover, float), not a default.

## 5. Components

The component voice is **refined and restrained**: quiet precision, soft physical
feedback, nothing that shouts. Every interactive element carries default, hover,
focus-visible, active, and disabled treatments.

### Buttons

- **Shape:** Full pill (`999px`), 0.75rem × 1.25rem padding, Geist 600, text-sm.
- **Primary:** Lamplight Gold background, Lamplight Ink text. Hover lifts to the
  brighter gold (`oklch(85% 0.13 84)`).
- **Ghost:** Transparent with a Hairline Strong border and Ink text; hover fills
  Felt Panel and shifts the border toward Ink Faint.
- **Active:** Subtle physical press — `translateY(1px) scale(0.99)` with a brisk
  ease-out (no overshoot). **Disabled:** opacity 0.5, `not-allowed`.

### Chips

- **Style:** Pill, Felt Raised background, Hairline border, Ink Muted text, text-xs.
  Used for role requirement tags and inline metadata. Quiet by default — chips
  label, they don't shout.

### Cards / Containers

- **Role Card:** A subtle `160deg` gradient from Felt Raised → Felt Panel,
  Hairline border, `1rem` (lg) radius, Resting shadow. **Hover** lifts
  `translateY(-3px)` to Hairline Strong + Lifted shadow; **focus-within** shifts the
  border to Lamplight Gold. The whole card is one click target via an `::after`
  inset overlay on the title link.
- **Panel:** Flat Felt Raised, Hairline border, lg radius, 1.5rem padding — the
  neutral container for forms and content blocks.
- **Internal Padding:** `1.5rem` (space-6) standard; `1.25rem` (space-5) for denser
  rows. **Never nest a card inside a card.**

### Inputs / Fields

- **Style:** Felt Panel fill, Hairline border, `0.625rem` (md) radius, Ink text.
  Placeholders use Ink Faint.
- **Hover:** Border to Hairline Strong. **Focus:** Border to Lamplight Gold (a
  deliberate border-shift, *no* glow box-shadow on fields). **Error:** field message
  in Not-a-Match red (`.field-error`).
- Textarea: vertical resize only, min-height 12rem, text-sm at snug leading.

### Navigation

- **App header:** Sticky, translucent Felt ground at 0.72 alpha with a 12px blur,
  Hairline bottom border. Brand wordmark in Fraunces with a brass `◆` mark.
- **Nav links:** text-sm, Ink Muted default; hover to Ink on a Felt Panel pill.

### Recommendation Badge (signature)

A pill that states the verdict tier in words **and** color **and** a leading dot —
never color alone. Built with `color-mix`: a 15%-tone fill, a 45%-tone border, a
full-tone dot, and a label lightened toward ink (`color-mix(tone, white 35%)`) so
it clears AA on the tinted fill. Four variants map to the signal palette:
`--strong`, `--possible`, `--weak`, `--not`.

### Score Ring & Dimension Bars (signature)

- **Score Ring:** An SVG progress ring whose stroke color is the score-threshold
  tone, with the overall 0–100 figure set in the Display face at its center. The
  ring fills from empty on load (`ring-fill`), instant under reduced motion.
- **Dimension Bars:** Per-dimension (skills, experience, seniority, domain,
  education) horizontal bars on a Felt Inset track, filled with a tone→accent
  gradient, growing from zero (`dim-grow`). The rank table renders a compact
  **minibar sparkline** of the same data.

### Rationale (signature)

The written verdict is set at text-lg in Ink Muted, capped at the 68ch measure,
opened with a Fraunces **drop-cap in Lamplight Gold** — the editorial flourish that
makes a verdict read like a considered note, not a system message.

## 6. Do's and Don'ts

### Do:

- **Do** keep Lamplight Gold scarce — action, selection, focus, the single key
  figure. If it's decorating, cut it (The Lamplight Rule).
- **Do** set every meaningful number in Geist Mono with tabular lining figures so
  columns align (The Tabular Truth Rule).
- **Do** build depth by stepping up the felt surface scale plus a hairline border;
  keep resting shadows barely perceptible (The Felt-Layer Rule).
- **Do** pair every verdict color with a word and/or a shape (the badge dot, the
  numeric score) so color is never the only signal — the WCAG 2.2 AA commitment.
- **Do** keep Ink Faint (`oklch(66%)`) as the floor for readable text; anything
  fainter must be decorative only. Re-verify contrast if the felt surfaces change.
- **Do** keep motion meaningful — value reveals (ring, bars) and state feedback —
  and ship a reduced-motion fallback for every animation.

### Don't:

- **Don't** drift toward a **generic ATS dashboard** (Workday/Greenhouse enterprise
  gray, cluttered, form-heavy).
- **Don't** ship a **bright SaaS template** look — purple gradients, uniform rounded
  card grids, the default Tailwind/shadcn aesthetic.
- **Don't** let it feel like a **cold AI scoring tool** — a black-box leaderboard. A
  score never appears without its rationale, strengths, and gaps.
- **Don't** adopt **busy consumer job-board** clutter (LinkedIn/Indeed noise and
  ad-dense chrome).
- **Don't** use a signal color (green/amber/orange/red) for anything that isn't a
  verdict, threshold, or error (The Quarantine Rule).
- **Don't** repeat the mono uppercase kicker above every section — one per page head
  only (The One Kicker Rule).
- **Don't** use gradient text (`background-clip: text`), decorative glassmorphism,
  colored side-stripe borders (`border-left`/`border-right` as accents), or nested
  cards. Depth is tonal; emphasis is weight, size, and the single brass accent.
- **Don't** use pure black (`#000`) or pure white (`#fff`) — the system runs on warm
  near-black and off-white ink.
