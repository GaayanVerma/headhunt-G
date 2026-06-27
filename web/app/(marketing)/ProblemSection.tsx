/** Band 5 — 03 · The Problem (dark). Two stat blocks frame the closing thesis. */

interface Stat {
  num: string;
  unit: string;
  label: string;
  desc: string;
}

const STATS: Stat[] = [
  {
    num: "4–8",
    unit: "weeks",
    label: "Average Time-to-Hire",
    desc: "By the time startups hire, product priorities have shifted.",
  },
  {
    num: "6–12",
    unit: "months",
    label: "Cost of One Wrong Hire",
    desc: "The cost isn't salary. It's lost momentum.",
  },
];

export function ProblemSection() {
  return (
    <section
      className="mk-band mk-band--dark mk-band--photo"
      style={{ ["--mk-bg"]: "url('/problem.webp')" } as React.CSSProperties}
      aria-labelledby="problem-heading"
    >
      <div className="mk-inner">
        <p className="kicker">03 — The Problem</p>
        <h2 id="problem-heading">
          Why We Do
          <br />
          What We Do
        </h2>
        <p className="mk-problem-intro">
          What we repeatedly heard across 50+ founder conversations:
        </p>

        <div className="mk-stat-grid">
          {STATS.map((stat) => (
            <div key={stat.label} className="mk-stat">
              <p className="mk-stat-fig">
                <span className="mk-stat-num">{stat.num}</span>
                <span className="mk-stat-unit">{stat.unit}</span>
              </p>
              <p className="mk-stat-label">{stat.label}</p>
              <p className="mk-stat-desc">{stat.desc}</p>
            </div>
          ))}
        </div>

        <p className="mk-problem-close">
          AI is commoditising average execution. Exceptional engineers are
          becoming disproportionately valuable.
        </p>
      </div>
    </section>
  );
}
