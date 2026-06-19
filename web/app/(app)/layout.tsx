import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Logomark } from "@/components/ui/Logomark";
import { SessionMenu } from "@/components/ui/SessionMenu";
import { getCurrentUser } from "@/lib/auth/session";

// Per-request render so the nonce CSP can inject matching nonces.
export const dynamic = "force-dynamic";

/** Authenticated app shell — sticky header + recruiter nav around the content. */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <>
      <header className="app-header">
        <Link href="/roles" className="brand" aria-label="HeadHunt home">
          <span className="brand-mark">
            <Logomark />
          </span>
          <span>
            Head<b>Hunt</b>
          </span>
        </Link>
        {user && (
          <nav className="app-nav" aria-label="Recruiter navigation">
            <Link href="/roles">
              <Icon name="briefcase" />
              Roles
            </Link>
            <Link href="/roles/new">
              <Icon name="plus" />
              New role
            </Link>
            <Link href="/settings/members">
              <Icon name="users" />
              Team
            </Link>
            <SessionMenu />
          </nav>
        )}
      </header>
      <main id="main" className="app-main">
        {children}
      </main>
    </>
  );
}
