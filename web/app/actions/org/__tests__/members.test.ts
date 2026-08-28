import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrgRole, Permission } from "@/lib/auth/permissions";

const h = vi.hoisted(() => ({
  authorize: vi.fn(),
  createInvitation: vi.fn(),
  getActiveOrganization: vi.fn(),
  getCurrentUser: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { createInvitation: h.createInvitation } } }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/auth/session", () => ({
  getActiveOrganization: h.getActiveOrganization,
  getCurrentUser: h.getCurrentUser,
}));
vi.mock("@/lib/email/send", () => ({ sendEmail: h.sendEmail }));
// members.ts reaches the DB client transitively; stub it so this stays a unit test.
vi.mock("@/lib/auth/role-resolution", () => ({ lookupMemberRole: vi.fn() }));
vi.mock("@/lib/repositories/organization", () => ({
  countOrgOwners: vi.fn(),
  removeMember: vi.fn(),
  setMemberRole: vi.fn(),
  detachSessionsFromOrg: vi.fn(),
  cancelInvitation: vi.fn(),
  refreshInvitationExpiry: vi.fn(),
  findInvitationDetailById: vi.fn(),
}));
vi.mock("@/lib/email/urls", () => ({
  invitationUrl: (id: string) => `https://app.example.com/accept-invitation/${id}`,
}));

import { inviteMemberAction } from "../members";

const EXPIRES = new Date("2026-09-01T00:00:00Z");

function form(email: unknown): FormData {
  const data = new FormData();
  if (email !== undefined) data.set("email", String(email));
  return data;
}

beforeEach(() => {
  h.authorize.mockReset().mockResolvedValue({
    ok: true,
    viewer: { orgId: "org-1", role: OrgRole.Owner },
  });
  h.createInvitation.mockReset().mockResolvedValue({ id: "inv-1", expiresAt: EXPIRES });
  h.getActiveOrganization.mockReset().mockResolvedValue({ id: "org-1", name: "Acme Talent" });
  h.getCurrentUser.mockReset().mockResolvedValue({ id: "u-1", name: "Dana Reed" });
  h.sendEmail.mockReset().mockResolvedValue({ delivered: true });
});

describe("inviteMemberAction", () => {
  it("requires member:invite", async () => {
    h.authorize.mockResolvedValue({ ok: false, error: "You don't have permission to do that." });
    const result = await inviteMemberAction(form("new@example.com"));
    expect(result).toEqual({ success: false, error: "You don't have permission to do that." });
    expect(h.authorize).toHaveBeenCalledWith(Permission.MemberInvite);
  });

  it("does not create an invitation when denied", async () => {
    h.authorize.mockResolvedValue({ ok: false, error: "nope" });
    await inviteMemberAction(form("new@example.com"));
    expect(h.createInvitation).not.toHaveBeenCalled();
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("rejects a malformed email before touching the invite API", async () => {
    const result = await inviteMemberAction(form("not-an-email"));
    expect(result.success).toBe(false);
    expect(h.createInvitation).not.toHaveBeenCalled();
  });

  it("rejects a missing email", async () => {
    const result = await inviteMemberAction(form(undefined));
    expect(result.success).toBe(false);
    expect(h.createInvitation).not.toHaveBeenCalled();
  });

  it("always invites as a member, never a higher role", async () => {
    await inviteMemberAction(form("new@example.com"));
    expect(h.createInvitation.mock.calls[0][0].body.role).toBe(OrgRole.Member);
  });

  it("never passes an organizationId, so the session's active org is used", async () => {
    await inviteMemberAction(form("new@example.com"));
    // Omitting the field makes Better Auth fall back to the session's org.
    expect(h.createInvitation.mock.calls[0][0].body).not.toHaveProperty("organizationId");
  });

  it("normalizes the email to lowercase", async () => {
    await inviteMemberAction(form("  New@Example.COM  "));
    expect(h.createInvitation.mock.calls[0][0].body.email).toBe("new@example.com");
  });

  it("emails the invitee the accept link", async () => {
    await inviteMemberAction(form("new@example.com"));
    const message = h.sendEmail.mock.calls[0][0];
    expect(message.to).toBe("new@example.com");
    expect(message.text).toContain("https://app.example.com/accept-invitation/inv-1");
  });

  it("names the org and inviter in the email", async () => {
    await inviteMemberAction(form("new@example.com"));
    const message = h.sendEmail.mock.calls[0][0];
    expect(message.subject).toContain("Acme Talent");
    expect(message.subject).toContain("Dana Reed");
  });

  it("returns the accept link and delivery status on success", async () => {
    const result = await inviteMemberAction(form("new@example.com"));
    expect(result).toEqual({
      success: true,
      email: "new@example.com",
      acceptUrl: "https://app.example.com/accept-invitation/inv-1",
      delivered: true,
    });
  });

  it("still succeeds when the email fails, so the link can be shared", async () => {
    h.sendEmail.mockResolvedValue({ delivered: false });
    const result = await inviteMemberAction(form("new@example.com"));
    // The row is already committed; reporting failure would strand a real invite.
    expect(result).toMatchObject({ success: true, delivered: false });
  });

  it("surfaces Better Auth's message when the invite is rejected", async () => {
    h.createInvitation.mockRejectedValue(
      new Error("User is already a member of this organization"),
    );
    const result = await inviteMemberAction(form("existing@example.com"));
    expect(result).toEqual({
      success: false,
      error: "User is already a member of this organization",
    });
  });

  it("does not send mail when the invite could not be created", async () => {
    h.createInvitation.mockRejectedValue(new Error("nope"));
    await inviteMemberAction(form("existing@example.com"));
    expect(h.sendEmail).not.toHaveBeenCalled();
  });
});
