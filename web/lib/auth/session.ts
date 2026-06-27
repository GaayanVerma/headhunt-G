import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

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
