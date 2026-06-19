/**
 * Decorative evaluation constellation — the product's score rings rendered as
 * generative SVG art (the brand's "imagery"). Pure SVG; all motion is CSS and
 * respects prefers-reduced-motion. aria-hidden: the headline carries meaning.
 */
export function MarketingHero() {
  return (
    <div className="mk-hero-art" aria-hidden="true">
      <svg viewBox="0 0 480 480" fill="none" role="presentation">
        <defs>
          <radialGradient id="mkGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="oklch(80% 0.13 84 / 0.16)" />
            <stop offset="100%" stopColor="oklch(80% 0.13 84 / 0)" />
          </radialGradient>
        </defs>

        <circle cx="240" cy="240" r="210" fill="url(#mkGlow)" />

        {/* constellation lines */}
        <g stroke="var(--color-border-strong)" strokeWidth="1" opacity="0.5">
          <line x1="240" y1="240" x2="116" y2="118" />
          <line x1="240" y1="240" x2="388" y2="150" />
          <line x1="240" y1="240" x2="360" y2="372" />
          <line x1="240" y1="240" x2="120" y2="360" />
        </g>

        {/* primary score ring (~82%) */}
        <g className="mk-ring mk-ring--primary">
          <circle cx="240" cy="240" r="92" stroke="var(--color-surface-3)" strokeWidth="10" />
          <circle
            cx="240"
            cy="240"
            r="92"
            stroke="var(--color-score-high)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="578"
            strokeDashoffset="104"
            transform="rotate(-90 240 240)"
          />
        </g>

        {/* satellites */}
        <g className="mk-ring mk-sat mk-sat--1">
          <circle cx="116" cy="118" r="38" stroke="var(--color-surface-3)" strokeWidth="6" />
          <circle cx="116" cy="118" r="38" stroke="var(--color-score-mid)" strokeWidth="6" strokeLinecap="round" strokeDasharray="239" strokeDashoffset="70" transform="rotate(-90 116 118)" />
        </g>
        <g className="mk-ring mk-sat mk-sat--2">
          <circle cx="388" cy="150" r="30" stroke="var(--color-surface-3)" strokeWidth="6" />
          <circle cx="388" cy="150" r="30" stroke="var(--color-rec-weak)" strokeWidth="6" strokeLinecap="round" strokeDasharray="188" strokeDashoffset="96" transform="rotate(-90 388 150)" />
        </g>
        <g className="mk-ring mk-sat mk-sat--3">
          <circle cx="360" cy="372" r="44" stroke="var(--color-surface-3)" strokeWidth="6" />
          <circle cx="360" cy="372" r="44" stroke="var(--color-score-high)" strokeWidth="6" strokeLinecap="round" strokeDasharray="276" strokeDashoffset="58" transform="rotate(-90 360 372)" />
        </g>
        <g className="mk-ring mk-sat mk-sat--4">
          <circle cx="120" cy="360" r="26" stroke="var(--color-surface-3)" strokeWidth="6" />
          <circle cx="120" cy="360" r="26" stroke="var(--color-rec-not)" strokeWidth="6" strokeLinecap="round" strokeDasharray="163" strokeDashoffset="110" transform="rotate(-90 120 360)" />
        </g>

        {/* nodes */}
        <g className="mk-nodes" fill="var(--color-accent)">
          <circle cx="116" cy="118" r="3" />
          <circle cx="388" cy="150" r="3" />
          <circle cx="360" cy="372" r="3" />
          <circle cx="120" cy="360" r="3" />
        </g>
      </svg>

      {/* product-true center label, overlaid */}
      <div className="mk-hero-figure">
        <span className="num">88</span>
        <small>strong match</small>
      </div>
    </div>
  );
}
