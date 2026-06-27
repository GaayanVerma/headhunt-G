/** Band 2 — 01 · Who We Are. Origin story (left) against three stance lines. */

const STANCE = [
  "We don't believe in volume-based hiring.",
  "We don't push resumes and call it matching.",
  "We understand this problem unusually deeply and are building toward it in new hiring primitives.",
];

export function WhoWeAreSection() {
  return (
    <section
      className="mk-band mk-band--dark mk-band--photo"
      style={{ ["--mk-bg"]: "url('/who-we-are.webp')" } as React.CSSProperties}
      aria-labelledby="who-we-are-heading"
    >
      <div className="mk-inner mk-cols">
        <div className="mk-section-head">
          <p className="kicker">01 — Who We Are</p>
          <h2 id="who-we-are-heading">
            Who
            <br />
            We Are
          </h2>
          <div className="mk-prose">
            <p>
              We&apos;re a bunch of engineers who have experienced{" "}
              <strong>broken hiring</strong> firsthand.
            </p>
            <p>
              We&apos;ve spoken to 50+ tech founders and seen the same pattern
              everywhere.
            </p>
            <p>Time-to-hire is broken. Cost-of-error is worse.</p>
          </div>
        </div>

        <ul className="mk-stance">
          {STANCE.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
