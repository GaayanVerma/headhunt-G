/** Band 6 — the close. Two-part dark CTA: the thesis, then "Let's Talk". */

const CONTACT_EMAIL = "hire@headhuntdev.com";

export function LetsTalkSection() {
  return (
    <section
      className="mk-band mk-band--dark"
      aria-labelledby="lets-talk-heading"
    >
      <div className="mk-inner">
        <p className="mk-cta-lead">
          Your search partner is the most important hire you&apos;ll make.
        </p>

        <hr className="mk-cta-rule" />

        <p className="kicker">
          Nothing changes the world faster than the right person working on the
          right problem
        </p>
        <h2 id="lets-talk-heading" className="mk-cta-talk">
          Let&apos;s Talk
        </h2>

        <div className="mk-cta-actions">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="btn btn--on-dark"
          >
            Book a Hiring Review
          </a>
          <p className="mk-cta-email">
            Or write to us directly:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </p>
          <p className="mk-cta-note">We get back to you ourselves. No bots were harmed in the making of this product.</p>
        </div>
      </div>
    </section>
  );
}
