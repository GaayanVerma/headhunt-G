import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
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
 * Redirects to /login when unauthenticated, or /onboarding when the user has no
 * active org yet. Signature unchanged from Phase 5 — every call site untouched.
 */
export async function getCurrentOrgId(): Promise<string> {
  const session = await getSession();
  if (!session?.session) redirect("/login");
  const orgId = session.session.activeOrganizationId;
  if (!orgId) redirect("/onboarding");
  return orgId;
}

export interface ActiveOrganization {
  id: string;
  name: string;
  role: string;
  /** Owner/admin may rename the org; plain members may not. */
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
      .select({ name: organization.name, role: member.role })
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

  const role = row.role ?? "member";
  return { id: orgId, name: row.name, role, canEdit: role === "owner" || role === "admin" };
});
