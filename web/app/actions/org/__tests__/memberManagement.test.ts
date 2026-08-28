import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrgRole, Permission } from "@/lib/auth/permissions";

const h = vi.hoisted(() => ({
  authorize: vi.fn(),
  lookupMemberRole: vi.fn(),
  countOrgOwners: vi.fn(),
  removeMember: vi.fn(),
  setMemberRole: vi.fn(),
  detachSessionsFromOrg: vi.fn(),
  cancelInvitation: vi.fn(),
  refreshInvitationExpiry: vi.fn(),
  findInvitationDetailById: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { createInvitation: vi.fn() } } }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/auth/role-resolution", () => ({ lookupMemberRole: h.lookupMemberRole }));
vi.mock("@/lib/auth/session", () => ({
  getActiveOrganization: vi.fn(),
  getCurrentUser: vi.fn(),
}));
vi.mock("@/lib/repositories/organization", () => ({
  countOrgOwners: h.countOrgOwners,
  removeMember: h.removeMember,
  setMemberRole: h.setMemberRole,
  detachSessionsFromOrg: h.detachSessionsFromOrg,
  cancelInvitation: h.cancelInvitation,
  refreshInvitationExpiry: h.refreshInvitationExpiry,
  findInvitationDetailById: h.findInvitationDetailById,
}));
vi.mock("@/lib/email/send", () => ({ sendEmail: h.sendEmail }));
vi.mock("@/lib/email/urls", () => ({ invitationUrl: (id: string) => `https://app.test/i/${id}` }));

import {
  cancelInvitationAction,
  removeMemberAction,
  resendInvitationAction,
  updateMemberRoleAction,
} from "../members";

const VIEWER = { orgId: "org-1", userId: "owner-1", role: OrgRole.Owner };
const TARGET = "member-2";

const INVITATION = {
  id: "inv-1",
  email: "invited@example.com",
  role: OrgRole.Member,
  status: "pending",
  expiresAt: new Date(Date.now() + 3600_000),
  organizationId: "org-1",
  organizationName: "Acme Talent",
  inviterName: "Dana Reed",
};

const allow = () => h.authorize.mockResolvedValue({ ok: true, viewer: VIEWER });
const deny = () => h.authorize.mockResolvedValue({ ok: false, error: "denied" });

beforeEach(() => {
  h.authorize.mockReset();
  allow();
  h.lookupMemberRole.mockReset().mockResolvedValue(OrgRole.Member);
  h.countOrgOwners.mockReset().mockResolvedValue(2);
  h.removeMember.mockReset().mockResolvedValue(true);
  h.setMemberRole.mockReset().mockResolvedValue(true);
  h.detachSessionsFromOrg.mockReset().mockResolvedValue(undefined);
  h.cancelInvitation.mockReset().mockResolvedValue(true);
  h.refreshInvitationExpiry.mockReset().mockResolvedValue(true);
  h.findInvitationDetailById.mockReset().mockResolvedValue({ ...INVITATION });
  h.sendEmail.mockReset().mockResolvedValue({ delivered: true });
});

describe("removeMemberAction", () => {
  it("requires member:remove", async () => {
    deny();
    expect(await removeMemberAction(TARGET)).toEqual({ success: false, error: "denied" });
    expect(h.authorize).toHaveBeenCalledWith(Permission.MemberRemove);
    expect(h.removeMember).not.toHaveBeenCalled();
  });

  it("removes the member and cuts their access to this org", async () => {
    expect(await removeMemberAction(TARGET)).toEqual({ success: true });
    expect(h.removeMember).toHaveBeenCalledWith("org-1", TARGET);
    expect(h.detachSessionsFromOrg).toHaveBeenCalledWith("org-1", TARGET);
  });

  it("always scopes to the viewer's own org", async () => {
    await removeMemberAction(TARGET);
    // An owner of org A must never be able to reach into another tenant.
    expect(h.removeMember.mock.calls[0][0]).toBe("org-1");
    expect(h.lookupMemberRole.mock.calls[0][0]).toBe("org-1");
  });

  it("refuses self-removal", async () => {
    const result = await removeMemberAction(VIEWER.userId);
    expect(result.success).toBe(false);
    expect(h.removeMember).not.toHaveBeenCalled();
  });

  it("refuses to remove the last owner", async () => {
    h.lookupMemberRole.mockResolvedValue(OrgRole.Owner);
    h.countOrgOwners.mockResolvedValue(1);
    const result = await removeMemberAction(TARGET);
    expect(result).toMatchObject({ success: false });
    expect(h.removeMember).not.toHaveBeenCalled();
  });

  it("allows removing an owner when another remains", async () => {
    h.lookupMemberRole.mockResolvedValue(OrgRole.Owner);
    h.countOrgOwners.mockResolvedValue(2);
    expect(await removeMemberAction(TARGET)).toEqual({ success: true });
  });

  it("refuses someone who is not in the org", async () => {
    h.lookupMemberRole.mockResolvedValue(undefined);
    const result = await removeMemberAction(TARGET);
    expect(result.success).toBe(false);
    expect(h.removeMember).not.toHaveBeenCalled();
  });

  it("does not detach sessions when the delete matched nothing", async () => {
    h.removeMember.mockResolvedValue(false);
    const result = await removeMemberAction(TARGET);
    expect(result.success).toBe(false);
    expect(h.detachSessionsFromOrg).not.toHaveBeenCalled();
  });
});

describe("updateMemberRoleAction", () => {
  it("requires member:role:update", async () => {
    deny();
    expect(await updateMemberRoleAction(TARGET, OrgRole.Owner)).toEqual({
      success: false,
      error: "denied",
    });
    expect(h.authorize).toHaveBeenCalledWith(Permission.MemberRoleUpdate);
  });

  it("promotes a member to owner", async () => {
    expect(await updateMemberRoleAction(TARGET, OrgRole.Owner)).toEqual({ success: true });
    expect(h.setMemberRole).toHaveBeenCalledWith("org-1", TARGET, OrgRole.Owner);
  });

  it("rejects a role outside the tenant role set", async () => {
    const result = await updateMemberRoleAction(TARGET, "poc");
    expect(result).toEqual({ success: false, error: "Invalid role." });
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("rejects a non-string role", async () => {
    const result = await updateMemberRoleAction(TARGET, { role: "owner" });
    expect(result.success).toBe(false);
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("refuses to demote the last owner", async () => {
    h.lookupMemberRole.mockResolvedValue(OrgRole.Owner);
    h.countOrgOwners.mockResolvedValue(1);
    const result = await updateMemberRoleAction(TARGET, OrgRole.Member);
    expect(result).toMatchObject({ success: false });
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("allows demoting an owner when another remains", async () => {
    h.lookupMemberRole.mockResolvedValue(OrgRole.Owner);
    h.countOrgOwners.mockResolvedValue(2);
    expect(await updateMemberRoleAction(TARGET, OrgRole.Member)).toEqual({ success: true });
  });

  it("does not count owners when promoting", async () => {
    await updateMemberRoleAction(TARGET, OrgRole.Owner);
    expect(h.countOrgOwners).not.toHaveBeenCalled();
  });
});

describe("cancelInvitationAction", () => {
  it("requires member:invite", async () => {
    deny();
    expect(await cancelInvitationAction("inv-1")).toEqual({ success: false, error: "denied" });
    expect(h.cancelInvitation).not.toHaveBeenCalled();
  });

  it("cancels within the viewer's org", async () => {
    expect(await cancelInvitationAction("inv-1")).toEqual({ success: true });
    expect(h.cancelInvitation).toHaveBeenCalledWith("org-1", "inv-1");
  });

  it("reports a no-op when nothing pending matched", async () => {
    h.cancelInvitation.mockResolvedValue(false);
    expect((await cancelInvitationAction("inv-1")).success).toBe(false);
  });
});

describe("resendInvitationAction", () => {
  it("requires member:invite", async () => {
    deny();
    expect(await resendInvitationAction("inv-1")).toEqual({ success: false, error: "denied" });
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("refuses an invitation belonging to another org", async () => {
    h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, organizationId: "org-999" });
    const result = await resendInvitationAction("inv-1");
    expect(result.success).toBe(false);
    expect(h.refreshInvitationExpiry).not.toHaveBeenCalled();
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("refuses an invitation that is no longer pending", async () => {
    h.findInvitationDetailById.mockResolvedValue({ ...INVITATION, status: "accepted" });
    const result = await resendInvitationAction("inv-1");
    expect(result.success).toBe(false);
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("refuses an unknown invitation", async () => {
    h.findInvitationDetailById.mockResolvedValue(undefined);
    expect((await resendInvitationAction("inv-1")).success).toBe(false);
  });

  it("pushes the expiry out and re-sends the same link", async () => {
    expect(await resendInvitationAction("inv-1")).toEqual({ success: true });
    expect(h.refreshInvitationExpiry).toHaveBeenCalledWith(
      "org-1",
      "inv-1",
      expect.any(Date),
    );
    const message = h.sendEmail.mock.calls[0][0];
    expect(message.to).toBe("invited@example.com");
    expect(message.text).toContain("https://app.test/i/inv-1");
  });

  it("reports a send failure so the owner knows to share the link", async () => {
    h.sendEmail.mockResolvedValue({ delivered: false });
    expect((await resendInvitationAction("inv-1")).success).toBe(false);
  });
});
