/**
 * The optimistic edge auth gate, as a pure decision so it can be unit-tested
 * (proxy.ts itself lives outside the vitest `include` globs).
 *
 * It may only consider the *presence* of a session cookie — it runs at the edge
 * before any database lookup. Whether that session is actually valid is decided
 * authoritatively server-side in getCurrentOrgId(). Crucially, the gate does NOT
 * redirect cookie-bearing requests away from /login: pairing such an optimistic
 * redirect with the server gate (which sends invalid sessions to /login) created
 * an infinite /login <-> /roles loop whenever a cookie outlived its session.
 */
export type GateDecision =
  | { type: "next" }
  | { type: "redirect"; to: string }
  | { type: "json401" };

export interface GateInput {
  pathname: string;
  hasSession: boolean;
}

function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/" ||
    pathname.startsWith("/accept-invitation") ||
    // Founder is signed out by definition; the unguessable token in the path is the credential.
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname.startsWith("/api/auth")
  );
}

export function decideGate({ pathname, hasSession }: GateInput): GateDecision {
  const isApi = pathname.startsWith("/api/") && !pathname.startsWith("/api/auth");

  if (!isPublicPath(pathname) && !hasSession) {
    return isApi ? { type: "json401" } : { type: "redirect", to: "/login" };
  }

  return { type: "next" };
}
