import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

/**
 * Redirect to `target` only when a *valid* session exists.
 *
 * Unlike the proxy's optimistic cookie-presence check, this performs a real
 * session lookup. A stale cookie (expired or revoked session) therefore falls
 * through without redirecting, so callers like /login render their form instead
 * of bouncing the visitor back into the old /login <-> /roles refresh loop.
 */
export async function redirectIfAuthenticated(target: string): Promise<void> {
  const session = await getSession();
  if (session?.session) redirect(target);
}
