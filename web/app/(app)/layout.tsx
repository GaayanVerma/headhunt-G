import Link from "next/link";
import { SessionMenu } from "@/components/ui/SessionMenu";
import { getCurrentUser } from "@/lib/auth/session";

// Per-request render so the nonce CSP can inject matching nonces.
export const dynamic = "force-dynamic";

/** Authenticated app shell — Fidelity header (wordmark · nav · founder · log out). */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <div className="shell">
      <header className="app-header">
        <div className="app-header-left">
          <Link href="/roles" className="brand" aria-label="HeadHunt Fidelity home">
            HeadHunt<span className="brand-suffix">Fidelity</span>
          </Link>
          {user && (
            <nav className="app-nav" aria-label="Primary">
              <Link href="/roles">Roles</Link>
              <Link href="/roles/new">Create Role</Link>
            </nav>
          )}
        </div>
        {user && (
          <div className="app-header-right">
            <span className="app-identity">
              <span className="app-identity-role">Founder</span>
              <span className="app-identity-org">Your Startup</span>
            </span>
            <SessionMenu />
          </div>
        )}
      </header>
      <main id="main" className="app-main">
        {children}
      </main>
    </div>
  );
}
