import { afterEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ env: { AUTH_URL: "https://app.example.com" as string | undefined } }));
vi.mock("@/lib/env", () => ({ env: h.env }));

import { appUrl, founderRegisterUrl, invitationUrl } from "../urls";

afterEach(() => {
  h.env.AUTH_URL = "https://app.example.com";
  delete process.env.VERCEL_URL;
  delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  vi.unstubAllEnvs();
});

describe("appUrl", () => {
  it("joins a path onto the configured base", () => {
    expect(appUrl("/roles")).toBe("https://app.example.com/roles");
  });

  it("tolerates a path with no leading slash", () => {
    expect(appUrl("roles")).toBe("https://app.example.com/roles");
  });

  it("strips a trailing slash from the base", () => {
    h.env.AUTH_URL = "https://app.example.com/";
    expect(appUrl("/roles")).toBe("https://app.example.com/roles");
  });

  it("falls back to the Vercel production URL", () => {
    h.env.AUTH_URL = undefined;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "prod.vercel.app";
    expect(appUrl("/roles")).toBe("https://prod.vercel.app/roles");
  });

  it("prefers the production URL over the per-deploy URL", () => {
    h.env.AUTH_URL = undefined;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "prod.vercel.app";
    process.env.VERCEL_URL = "deploy-xyz.vercel.app";
    expect(appUrl("/roles")).toBe("https://prod.vercel.app/roles");
  });

  it("throws rather than emitting a link to nowhere", () => {
    h.env.AUTH_URL = undefined;
    expect(() => appUrl("/roles")).toThrow(/AUTH_URL/);
  });
});

describe("link builders", () => {
  it("points an invitation at the accept route", () => {
    expect(invitationUrl("inv-123")).toBe("https://app.example.com/accept-invitation/inv-123");
  });

  it("points a founder invite at the register route", () => {
    expect(founderRegisterUrl("tok-abc")).toBe("https://app.example.com/register/tok-abc");
  });

  it("encodes ids that would otherwise alter the path", () => {
    expect(invitationUrl("a/../b")).toBe("https://app.example.com/accept-invitation/a%2F..%2Fb");
  });
});
