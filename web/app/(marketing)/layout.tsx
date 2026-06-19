import Link from "next/link";
import { Logomark } from "@/components/ui/Logomark";

export const dynamic = "force-dynamic";

/** Public marketing shell — its own lightweight chrome, no recruiter app nav. */
export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mk">
      <header className="mk-header">
        <Link href="/" className="brand" aria-label="HeadHunt home">
          <span className="brand-mark">
            <Logomark />
          </span>
          <span>
            Head<b>Hunt</b>
          </span>
        </Link>
        <Link href="/login" className="mk-signin">
          Sign in
        </Link>
      </header>

      <main id="main">{children}</main>

      <footer className="mk-footer">
        <Link href="/" className="brand" aria-label="HeadHunt home">
          <span className="brand-mark">
            <Logomark />
          </span>
          <span>
            Head<b>Hunt</b>
          </span>
        </Link>
        <p className="muted">A recruiter&apos;s decision-support desk.</p>
      </footer>
    </div>
  );
}
