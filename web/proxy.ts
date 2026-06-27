import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, clientKeyFromHeaders } from "@/lib/rate-limit";

/**
 * Auth gate (optimistic cookie check — Better Auth's recommended edge pattern)
 * + per-request nonce CSP + a rate limit on the AI invoke path. Pages redirect to
 * /login; API requests get 401 JSON. The active-org → /onboarding gate is enforced
 * server-side in getCurrentOrgId().
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const hasSession = !!getSessionCookie(request);

  // Logged-in users shouldn't see the login page — send them to the dashboard.
  if (hasSession && pathname === "/login") {
    return NextResponse.redirect(new URL("/roles", request.url));
  }

  const isPublic =
    pathname === "/login" ||
    pathname === "/" ||
    pathname.startsWith("/accept-invitation") ||
    pathname.startsWith("/api/auth");
  const isApi = pathname.startsWith("/api/") && !pathname.startsWith("/api/auth");

  if (!isPublic && !hasSession) {
    if (isApi) {
      return NextResponse.json(
        { success: false, error: "Not authenticated." },
        { status: 401 },
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Guard the expensive Bedrock path: cap requests per client per window.
  if (pathname.startsWith("/api/evaluate")) {
    const { allowed, retryAfterSeconds } = checkRateLimit(
      clientKeyFromHeaders(request.headers),
      Date.now(),
    );
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: "Rate limit exceeded. Try again shortly." },
        { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
      );
    }
  }

  // React's dev build uses eval() for HMR/debugging; allow it in dev only.
  const devEval = process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : "";
  const nonce = btoa(crypto.randomUUID());
  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${devEval}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Skip Next internals AND static public assets (images / fonts / media).
  // Without the file-extension exclusion the auth gate 307-redirects
  // /hero.webp (and every other public asset) to /login for logged-out visitors.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|eot|mp4|webm|mp3)$).*)",
  ],
};
