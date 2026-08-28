import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrgRole } from "@/lib/auth/permissions";

const h = vi.hoisted(() => ({
  signUpEmail: vi.fn(),
  findInvitationDetailById: vi.fn(),
  acceptInvitationForUser: vi.fn(),
  setActiveOrgForAllUserSessions: vi.fn(),
  findFounderInvitationById: vi.fn(),
  markFounderInvitationAccepted: vi.fn(),
  findUserByEmail: vi.fn(),
}));

vi.mock("@/lib/repositories/user", () => ({ findUserByEmail: h.findUserByEmail }));
// redirect() throws by design; the tests assert the destination it was called with.
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT:${to}`);
  },
  RedirectType: { replace: "replace", push: "push" },
}));

async function expectRedirect(promise: Promise<unknown>, to: string) {
  await expect(promise).rejects.toThrow(`NEXT_REDIRECT:${to}`);
}

vi.mock("@/lib/repositories/founderInvitation", () => ({
  FounderInviteStatus: { Pending: "pending", Accepted: "accepted", Revoked: "revoked" },
  findFounderInvitationById: h.findFounderInvitationById,
  markFounderInvitationAccepted: h.markFounderInvitationAccepted,
}));

vi.mock("@/lib/auth", () => ({ auth: { api: { signUpEmail: h.signUpEmail } } }));
vi.mock("@/lib/repositories/organization", () => ({
  findInvitationDetailById: h.findInvitationDetailById,
  acceptInvitationForUser: h.acceptInvitationForUser,
  setActiveOrgForAllUserSessions: h.setActiveOrgForAllUserSessions,
}));

import { registerFounderAction, registerFromInvitationAction } from "../register";

const FUTURE = new Date(Date.now() + 60 * 60 * 1000);
const PAST = new Date(Date.now() - 60 * 60 * 1000);

const INVITATION = {
  id: "inv-1",
  email: "invited@example.com",
  role: OrgRole.Member,
  status: "pending",
  expiresAt: FUTURE,
  organizationId: "org-1",
  organizationName: "Acme Talent",
  inviterName: "Dana Reed",
};

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const VALID = { name: "Sam Patel", password: "correct-horse" };

beforeEach(() => {
  h.signUpEmail.mockReset().mockResolvedValue({ user: { id: "u-new" } });
  h.findInvitationDetailById.mockReset().mockResolvedValue({ ...INVITATION });
  h.acceptInvitationForUser.mockReset().mockResolvedValue(true);
  h.setActiveOrgForAllUserSessions.mockReset().mockResolvedValue(undefined);
  h.findFounderInvitationById.mockReset().mockResolvedValue({
    id: "fi-1",
    email: "founder@example.com",
    name: "Fran Founder",
    suggestedOrgName: "Northwind",
    status: "pending",
    expiresAt: FUTURE,
  });
  h.markFounderInvitationAccepted.mockReset().mockResolvedValue(true);
  h.findUserByEmail.mockReset().mockResolvedValue(undefined);
});

describe("registerFromInvitationAction", () => {
  it("creates the account, joins the org, and sets the active org", async () => {
    await expectRedirect(registerFromInvitationAction("inv-1", form(VALID)), "/roles");
    expect(h.acceptInvitationForUser).toHaveBeenCalledWith({
      invitationId: "inv-1",
      userId: "u-new",
      organizationId: "org-1",
      role: OrgRole.Member,
    });
    expect(h.setActiveOrgForAllUserSessions).toHaveBeenCalledWith("u-new", "org-1");
  });

  it("takes the email from the invitation, not the form", async () => {
    await expectRedirect(
      registerFromInvitationAction("inv-1", form({ ...VALID, email: "attacker@evil.example" })),
      "/roles",
    );
    expect(h.signUpEmail.mock.calls[0][0].body.email).toBe("invited@example.com");
  });

  it("rejects a password under 8 characters", async () => {
    const result = await registerFromInvitationAction("inv-1", form({ ...VALID, password: "short" }));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("rejects a blank name", async () => {
    const result = await registerFromInvitationAction("inv-1", form({ ...VALID, name: "   " }));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("refuses an unknown invitation", async () => {
    h.findInvitationDetailById.mockResolvedValue(undefined);
    const result = await registerFromInvitationAction("nope", form(VALID));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("refuses an expired invitation", async () => {
    h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, expiresAt: PAST });
    const result = await registerFromInvitationAction("inv-1", form(VALID));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it.each(["accepted", "canceled", "rejected"])(
    "refuses an invitation already in status %s",
    async (status) => {
      h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, status });
      const result = await registerFromInvitationAction("inv-1", form(VALID));
      expect(result.success).toBe(false);
      expect(h.signUpEmail).not.toHaveBeenCalled();
    },
  );

  it("degrades an unknown stored role to member rather than trusting it", async () => {
    h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, role: "owner-ish-typo" });
    await expectRedirect(registerFromInvitationAction("inv-1", form(VALID)), "/roles");
    expect(h.acceptInvitationForUser.mock.calls[0][0].role).toBe(OrgRole.Member);
  });

  it("honours an owner invitation", async () => {
    h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, role: OrgRole.Owner });
    await expectRedirect(registerFromInvitationAction("inv-1", form(VALID)), "/roles");
    expect(h.acceptInvitationForUser.mock.calls[0][0].role).toBe(OrgRole.Owner);
  });

  it("surfaces a sign-up failure", async () => {
    h.signUpEmail.mockRejectedValue(new Error("User already exists"));
    const result = await registerFromInvitationAction("inv-1", form(VALID));
    expect(result).toEqual({ success: false, error: "User already exists" });
    expect(h.acceptInvitationForUser).not.toHaveBeenCalled();
  });

  it("refuses when the address already has an account", async () => {
    h.findUserByEmail.mockResolvedValue({ id: "u-old", name: "Sam", email: "invited@example.com" });
    // Two invites to one address: once the first is accepted the second must not re-register.
    const result = await registerFromInvitationAction("inv-1", form(VALID));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("reports failure when the invitation was consumed concurrently", async () => {
    h.acceptInvitationForUser.mockResolvedValue(false);
    const result = await registerFromInvitationAction("inv-1", form(VALID));
    expect(result.success).toBe(false);
    // No membership was created, so the session must not point at that tenant.
    expect(h.setActiveOrgForAllUserSessions).not.toHaveBeenCalled();
  });
});

describe("registerFounderAction", () => {
  it("creates the account, claims the invitation, and lands on /onboarding", async () => {
    // The redirect happens in the action so the consumed register link never re-renders.
    await expectRedirect(registerFounderAction("fi-1", form(VALID)), "/onboarding");
    expect(h.markFounderInvitationAccepted).toHaveBeenCalledWith("fi-1", "u-new");
  });

  it("creates no membership — the founder makes their own org next", async () => {
    await expectRedirect(registerFounderAction("fi-1", form(VALID)), "/onboarding");
    expect(h.acceptInvitationForUser).not.toHaveBeenCalled();
    expect(h.setActiveOrgForAllUserSessions).not.toHaveBeenCalled();
  });

  it("takes the email from the invitation, not the form", async () => {
    await expectRedirect(
      registerFounderAction("fi-1", form({ ...VALID, email: "attacker@evil.example" })),
      "/onboarding",
    );
    expect(h.signUpEmail.mock.calls[0][0].body.email).toBe("founder@example.com");
  });

  it("refuses an unknown token", async () => {
    h.findFounderInvitationById.mockResolvedValue(undefined);
    expect((await registerFounderAction("nope", form(VALID))).success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("refuses an expired token", async () => {
    h.findFounderInvitationById.mockResolvedValue({
      id: "fi-1", email: "founder@example.com", name: null,
      suggestedOrgName: null, status: "pending", expiresAt: PAST,
    });
    expect((await registerFounderAction("fi-1", form(VALID))).success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it.each(["accepted", "revoked"])("refuses a token in status %s", async (status) => {
    h.findFounderInvitationById.mockResolvedValue({
      id: "fi-1", email: "founder@example.com", name: null,
      suggestedOrgName: null, status, expiresAt: FUTURE,
    });
    expect((await registerFounderAction("fi-1", form(VALID))).success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("rejects a short password before creating anything", async () => {
    const result = await registerFounderAction("fi-1", form({ ...VALID, password: "short" }));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("reports failure when the token was claimed concurrently", async () => {
    h.markFounderInvitationAccepted.mockResolvedValue(false);
    // Without the grant they'd land on /onboarding with no way forward.
    expect((await registerFounderAction("fi-1", form(VALID))).success).toBe(false);
  });

  it("refuses when the address already has an account", async () => {
    h.findUserByEmail.mockResolvedValue({ id: "u-old", name: "Fran", email: "founder@example.com" });
    const result = await registerFounderAction("fi-1", form(VALID));
    expect(result.success).toBe(false);
    expect(h.signUpEmail).not.toHaveBeenCalled();
  });

  it("surfaces a sign-up failure", async () => {
    h.signUpEmail.mockRejectedValue(new Error("User already exists"));
    expect(await registerFounderAction("fi-1", form(VALID))).toEqual({
      success: false,
      error: "User already exists",
    });
    expect(h.markFounderInvitationAccepted).not.toHaveBeenCalled();
  });
});
