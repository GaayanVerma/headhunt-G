import { describe, expect, test } from "vitest";
import { decideGate } from "@/lib/auth/gate";

/**
 * The auth gate is the optimistic edge half of authentication. It may only use
 * the *presence* of a session cookie (it runs before any DB lookup). The
 * authoritative validity check lives server-side in getCurrentOrgId().
 *
 * Loop-prevention invariant: the gate must NEVER redirect a cookie-bearing
 * request away from /login. Doing so (combined with the server gate sending
 * invalid sessions back to /login) is what produced the infinite refresh loop
 * when a cookie outlived its session.
 */
describe("decideGate", () => {
  test("redirects a logged-out visitor from a protected page to /login", () => {
    expect(decideGate({ pathname: "/roles", hasSession: false })).toEqual({
      type: "redirect",
      to: "/login",
    });
  });

  test("returns a 401 for logged-out non-auth API requests", () => {
    expect(decideGate({ pathname: "/api/roles", hasSession: false })).toEqual({
      type: "json401",
    });
  });

  test("lets /api/auth through even when logged out", () => {
    expect(decideGate({ pathname: "/api/auth/sign-in", hasSession: false })).toEqual({
      type: "next",
    });
  });

  test("lets logged-out visitors reach public pages", () => {
    expect(decideGate({ pathname: "/", hasSession: false })).toEqual({ type: "next" });
    expect(decideGate({ pathname: "/login", hasSession: false })).toEqual({ type: "next" });
    expect(decideGate({ pathname: "/accept-invitation/abc123", hasSession: false })).toEqual({
      type: "next",
    });
  });

  test("lets a logged-out founder reach their /register link", () => {
    // Without this the emailed link 307s to /login, which has no register form.
    expect(decideGate({ pathname: "/register/abc123", hasSession: false })).toEqual({
      type: "next",
    });
  });

  test("still protects other paths that merely start similarly", () => {
    expect(decideGate({ pathname: "/roles/new", hasSession: false })).toEqual({
      type: "redirect",
      to: "/login",
    });
  });

  test("does NOT bounce a cookie-bearing request away from /login (no redirect loop)", () => {
    expect(decideGate({ pathname: "/login", hasSession: true })).toEqual({ type: "next" });
  });

  test("lets a cookie-bearing request reach a protected page so the server gate can validate it", () => {
    expect(decideGate({ pathname: "/roles", hasSession: true })).toEqual({ type: "next" });
  });
});
