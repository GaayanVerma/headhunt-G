import { env } from "@/lib/env";

/** From config, never request headers — a poisoned Host would mint invite links to someone else's site. */
function resolveBaseUrl(): string {
  const vercelProd =
    process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  const vercel = process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`;
  const base = [env.AUTH_URL, vercelProd, vercel].find(Boolean);
  if (!base) {
    // Better to fail loudly than to mail out links pointing at localhost.
    throw new Error("Cannot build email links: set AUTH_URL (or deploy on Vercel).");
  }
  return base.replace(/\/+$/, "");
}

/** `appUrl("/accept-invitation/abc")` → `https://app.example.com/accept-invitation/abc`. */
export function appUrl(path: string): string {
  return `${resolveBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The link an invited teammate follows to join an existing organization. */
export function invitationUrl(invitationId: string): string {
  return appUrl(`/accept-invitation/${encodeURIComponent(invitationId)}`);
}

/** The link a POC-invited founder follows to register and create their org. */
export function founderRegisterUrl(token: string): string {
  return appUrl(`/register/${encodeURIComponent(token)}`);
}
