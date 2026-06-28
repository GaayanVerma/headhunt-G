import { beforeEach, expect, test, vi } from "vitest";

/**
 * redirectIfAuthenticated is the authoritative counterpart to the optimistic
 * edge gate. It performs a real session lookup, so a stale cookie (expired or
 * revoked session) does NOT redirect — the caller renders instead. This is what
 * lets /login show its form to a stale-cookie visitor rather than bouncing them
 * back into the loop.
 */
const getSession = vi.fn();
const redirect = vi.fn();

vi.mock("@/lib/auth/session", () => ({ getSession: () => getSession() }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => redirect(to) }));

const { redirectIfAuthenticated } = await import("@/lib/auth/redirect-if-authed");

beforeEach(() => {
  getSession.mockReset();
  redirect.mockReset();
});

test("redirects to the target when a valid session exists", async () => {
  getSession.mockResolvedValue({
    session: { activeOrganizationId: "org_1" },
    user: { id: "u1" },
  });

  await redirectIfAuthenticated("/roles");

  expect(redirect).toHaveBeenCalledWith("/roles");
});

test("does not redirect when the session is null (stale cookie)", async () => {
  getSession.mockResolvedValue(null);

  await redirectIfAuthenticated("/roles");

  expect(redirect).not.toHaveBeenCalled();
});
