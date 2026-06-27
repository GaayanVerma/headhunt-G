/** Band 1 — masthead hero on a near-black panel. Copy verbatim from the comp. */
export function HeroSection() {
  return (
    <section
      className="mk-band mk-band--dark mk-band--photo mk-hero"
      style={{ ["--mk-bg"]: "url('/hero.webp')" } as React.CSSProperties}
      aria-labelledby="hero-heading"
    >
      <div className="mk-inner mk-hero-inner">
        <div className="mk-hero-top">
          <p className="kicker">Built for the pace of Indian startups</p>
          <h1 id="hero-heading" className="mk-hero-display">
            Make hiring your competitive advantage.
          </h1>
        </div>

        <div className="mk-hero-foot">
          <p className="mk-hero-sub">
            India&apos;s engineering talent layer.
            <br />
            Vetted for Ownership and Execution.
          </p>
          <div className="mk-hero-stats">
            <div className="mk-stat-inline">
              <b>200+</b>
              <span>Candidates Vetted </span>
            </div>
            <div className="mk-stat-inline">
              <b>10 days</b>
              <span>Avg. time to first qualified candidate</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
