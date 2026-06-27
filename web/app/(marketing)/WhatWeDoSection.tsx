/** Band 4 — 02 · What We Do (white). Lede, then a numbered process list. */

interface Step {
  n: string;
  title: string;
  body: React.ReactNode;
}

const STEPS: Step[] = [
  {
    n: "01",
    title: "Understand the Problem",
    body: "We start with the outcomes the role needs to deliver, not just the job description.",
  },
  {
    n: "02",
    title: "Find Exceptional Builders",
    body: "We source from curated talent networks and identify engineers with strong public and private signals.",
  },
  {
    n: "03",
    title: "Evaluate for Startup Success",
    body: "We assess technical capability, ownership, execution style, and startup fit.",
  },
  {
    n: "04",
    title: "Make High-Conviction Introductions",
    body: (
      <>
        <p>A small number of candidates.</p>
        <p>A high probability of fit.</p>
      </>
    ),
  },
];

export function WhatWeDoSection() {
  return (
    <section
      id="what-we-do"
      className="mk-band"
      aria-labelledby="what-we-do-heading"
    >
      <div className="mk-inner">
        <div className="mk-wwd-top">
          <div>
            <p className="kicker">02 — What We Do</p>
            <h2 id="what-we-do-heading">
              What
              <br />
              We Do
            </h2>
          </div>
          <div className="mk-wwd-lede">
            <p>
              A hiring partner that understands{" "}
              <strong>exactly what you&apos;re looking for</strong>. Not just the
              job description, but the problem you&apos;re actually trying to
              solve.
            </p>
            <p>Then we go find the rare engineers who can deliver on it.</p>
          </div>
        </div>

        <ol className="mk-steps">
          {STEPS.map((step) => (
            <li key={step.n} className="mk-step-row">
              <span className="mk-step-idx" aria-hidden="true">
                {step.n}
              </span>
              <h3 className="mk-step-title">{step.title}</h3>
              <div className="mk-step-desc">{step.body}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
