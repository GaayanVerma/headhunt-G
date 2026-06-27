import Link from "next/link";

export const dynamic = "force-dynamic";

const CONTACT_EMAIL = "hire@headhuntdev.com";

/**
 * Public marketing shell — an editorial "fidelity report" register, distinct
 * from the recruiter app chrome. The nav is overlaid on the dark hero; the
 * footer closes the page on white. CTAs reach us by mail; existing founders
 * sign in.
 */
export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mk-site">
      <header>
        <nav className="mk-nav" aria-label="Primary">
          <Link href="/" className="mk-wordmark" aria-label="HeadHunt home">
            HeadHunt
          </Link>
          <div className="mk-nav-links">
            <a href="#what-we-do" className="mk-nav-link">
              How it Works
            </a>
            <a href={`mailto:${CONTACT_EMAIL}`} className="btn btn--on-dark">
              Book a Call
            </a>
            <Link href="/login" className="mk-nav-link">
              Sign in
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">{children}</main>

      <footer className="mk-footer">
        <Link href="/" className="mk-wordmark" aria-label="HeadHunt home">
          HeadHunt
        </Link>
        <p className="mk-footer-meta">© 2025 HeadHunt — headhuntdev.com</p>
        <a href={`mailto:${CONTACT_EMAIL}`} className="mk-footer-mail">
          {CONTACT_EMAIL}
        </a>
      </footer>
    </div>
  );
}
