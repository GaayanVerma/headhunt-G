import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { SessionMenu } from "@/components/ui/SessionMenu";
import { can, Permission } from "@/lib/auth/permissions";
import { platformRoleFromUser } from "@/lib/auth/role-resolution";
import { getActiveOrganization, getCurrentUser } from "@/lib/auth/session";

// Per-request render so the nonce CSP can inject matching nonces.
export const dynamic = "force-dynamic";

/** Authenticated app shell — Fidelity header (wordmark · nav · identity · log out). */
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const org = user ? await getActiveOrganization() : null;
  const isPlatformAdmin = Boolean(platformRoleFromUser(user));
  const canCreateRole = Boolean(org && can(org.role, Permission.RoleCreate));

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
              {canCreateRole ? <Link href="/roles/new">Create Role</Link> : null}

              {isPlatformAdmin ? <Link href="/dev-admin">Admin</Link> : null}
            </nav>
          )}
        </div>
        {user && (
          <div className="app-header-right">
            <Link href="/settings/profile" className="app-identity" aria-label="Account settings">
              <span className="app-identity-text">
                <span className="app-identity-role">{user.name}</span>
                <span className="app-identity-org">{org?.name ?? "Your startup"}</span>
              </span>
              <Avatar name={user.name} src={user.image} size={36} />
            </Link>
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
