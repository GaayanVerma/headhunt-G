import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { can, Permission, type Role } from "@/lib/auth/permissions";
import { platformRoleFromUser, resolveRole } from "@/lib/auth/role-resolution";
import { db } from "@/lib/db/client";
import { member, organization } from "@/lib/db/schema";
import { withRetry } from "@/lib/repositories/utils";

// Cached per request so the layout and the page share a single session lookup.
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}

/**
 * The org id for the current request = the session's active organization.
 * Redirects to /login when unauthenticated. When the user has no active org
 * yet, redirects a platform admin (POC) to /dev-admin to pick one — POC never
 * has a membership row to default an active org from — and everyone else to
 * /onboarding to create their org. Signature unchanged from Phase 5 — every
 * call site untouched.
 */
export async function getCurrentOrgId(): Promise<string> {
  const session = await getSession();
  if (!session?.session) redirect("/login");
  const orgId = session.session.activeOrganizationId;
  if (!orgId) {
    redirect(platformRoleFromUser(session.user) ? "/dev-admin" : "/onboarding");
  }
  return orgId;
}

export interface ActiveOrganization {
  id: string;
  name: string;
  role: Role;
  /** Whether the caller may rename this org (`Permission.OrgUpdate`). */
  canEdit: boolean;
}

/**
 * The current session's active organization plus the caller's role in it, or
 * null when unauthenticated / no active org. Cached per request (shares the
 * `getSession` lookup) so the header and the settings page query once.
 */
export const getActiveOrganization = cache(async (): Promise<ActiveOrganization | null> => {
  const session = await getSession();
  const orgId = session?.session?.activeOrganizationId;
  const userId = session?.user?.id;
  if (!orgId || !userId) return null;

  const rows = await withRetry(() =>
    db
      .select({ name: organization.name, orgRole: member.role })
      .from(organization)
      .leftJoin(
        member,
        and(eq(member.organizationId, organization.id), eq(member.userId, userId)),
      )
      .where(eq(organization.id, orgId))
      .limit(1),
  );
  const row = rows[0];
  if (!row) return null;

  const role = resolveRole(platformRoleFromUser(session?.user), row.orgRole);
  return { id: orgId, name: row.name, role, canEdit: can(role, Permission.OrgUpdate) };
});
