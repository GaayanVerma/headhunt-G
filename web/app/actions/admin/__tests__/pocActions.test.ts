import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  requirePlatformAdmin: vi.fn(),
  searchOrganizations: vi.fn(),
  findOrganizationById: vi.fn(),
  searchOrgMembers: vi.fn(),
  setMemberRole: vi.fn(),
  countOrgOwners: vi.fn(),
  lookupMemberRole: vi.fn(),
  setPlatformRole: vi.fn(),
}));
vi.mock("@/lib/auth/viewer", () => ({ requirePlatformAdmin: h.requirePlatformAdmin }));
vi.mock("@/lib/auth/role-resolution", () => ({ lookupMemberRole: h.lookupMemberRole }));
vi.mock("@/lib/repositories/organization", () => ({
  searchOrganizations: h.searchOrganizations,
  findOrganizationById: h.findOrganizationById,
  searchOrgMembers: h.searchOrgMembers,
  setMemberRole: h.setMemberRole,
  countOrgOwners: h.countOrgOwners,
}));
vi.mock("@/lib/repositories/user", () => ({ setPlatformRole: h.setPlatformRole }));

import {
  openOrganizationAction,
  searchOrganizationsAction,
  searchOrgMembersAction,
  setMemberRoleAction,
  setPlatformRoleAction,
} from "../pocActions";

/** Denial is signalled by a throw (forbidden()/redirect()), never a return value. */
const DENIED = new Error("not a platform admin");

beforeEach(() => {
  for (const mock of Object.values(h)) mock.mockReset();
  h.requirePlatformAdmin.mockResolvedValue({ userId: "poc-1" });
  // Defaults for the last-owner guard: target is a member, org has 2 owners.
  h.lookupMemberRole.mockResolvedValue("member");
  h.countOrgOwners.mockResolvedValue(2);
  h.setMemberRole.mockResolvedValue(true);
});

describe("read actions are gated", () => {
  it("searchOrganizationsAction hits no repo when denied", async () => {
    h.requirePlatformAdmin.mockRejectedValueOnce(DENIED);
    await expect(searchOrganizationsAction("acme")).rejects.toThrow();
    expect(h.searchOrganizations).not.toHaveBeenCalled();
  });

  it("openOrganizationAction hits no repo when denied", async () => {
    h.requirePlatformAdmin.mockRejectedValueOnce(DENIED);
    await expect(openOrganizationAction("org-a")).rejects.toThrow();
    expect(h.findOrganizationById).not.toHaveBeenCalled();
  });

  it("searchOrgMembersAction hits no repo when denied", async () => {
    h.requirePlatformAdmin.mockRejectedValueOnce(DENIED);
    await expect(searchOrgMembersAction("org-a", "ada")).rejects.toThrow();
    expect(h.searchOrgMembers).not.toHaveBeenCalled();
  });
});

describe("searchOrgMembersAction", () => {
  const row = {
    id: "u1",
    name: "Ada",
    email: "ada@example.com",
    createdAt: new Date("2026-01-15T00:00:00Z"),
    platformRole: null,
    role: "owner",
  };

  it("normalizes the stored role and flags platform admins", async () => {
    h.searchOrgMembers.mockResolvedValueOnce([
      row,
      { ...row, id: "u2", role: "admin", platformRole: "poc" },
    ]);
    const res = await searchOrgMembersAction("org-a", "a");
    expect(res.success).toBe(true);
    if (!res.success) return;
    expect(res.data[0]).toMatchObject({ id: "u1", role: "owner", isPlatformAdmin: false });
    // legacy "admin" degrades to member; poc surfaces as a flag, not a raw value
    expect(res.data[1]).toMatchObject({ id: "u2", role: "member", isPlatformAdmin: true });
    expect(res.data[0]?.joinedAt).toBeTypeOf("string");
  });

  it("returns a friendly error instead of throwing when the query fails", async () => {
    h.searchOrgMembers.mockRejectedValueOnce(new Error("cluster asleep"));
    const res = await searchOrgMembersAction("org-a", "a");
    expect(res).toEqual({ success: false, error: "Couldn't load that. Please try again." });
  });
});

describe("openOrganizationAction", () => {
  it("reports a missing org rather than rendering nothing", async () => {
    h.findOrganizationById.mockResolvedValueOnce(undefined);
    const res = await openOrganizationAction("gone");
    expect(res).toEqual({ success: false, error: "That organization no longer exists." });
  });
});

describe("setMemberRoleAction", () => {
  it("requires platform admin before touching the repo", async () => {
    h.requirePlatformAdmin.mockRejectedValueOnce(DENIED);
    await expect(setMemberRoleAction("org-a", "user-1", "owner")).rejects.toThrow();
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("rejects an invalid role without touching the repo", async () => {
    const res = await setMemberRoleAction("org-a", "user-1", "superadmin");
    expect(res).toEqual({ success: false, error: "Invalid role." });
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("saves a valid role", async () => {
    const res = await setMemberRoleAction("org-a", "user-1", "owner");
    expect(res).toEqual({ success: true });
    expect(h.setMemberRole).toHaveBeenCalledWith("org-a", "user-1", "owner");
  });

  it("refuses to demote the organization's only owner", async () => {
    h.lookupMemberRole.mockResolvedValueOnce("owner");
    h.countOrgOwners.mockResolvedValueOnce(1);
    const res = await setMemberRoleAction("org-a", "user-1", "member");
    expect(res).toEqual({
      success: false,
      error: "This is the organization's only owner. Promote someone else first.",
    });
    expect(h.setMemberRole).not.toHaveBeenCalled();
  });

  it("allows demoting an owner while another owner remains", async () => {
    h.lookupMemberRole.mockResolvedValueOnce("owner");
    h.countOrgOwners.mockResolvedValueOnce(2);
    const res = await setMemberRoleAction("org-a", "user-1", "member");
    expect(res).toEqual({ success: true });
    expect(h.setMemberRole).toHaveBeenCalledWith("org-a", "user-1", "member");
  });

  it("skips the owner check entirely when promoting", async () => {
    const res = await setMemberRoleAction("org-a", "user-1", "owner");
    expect(res).toEqual({ success: true });
    expect(h.countOrgOwners).not.toHaveBeenCalled();
  });

  it("reports a failure rather than a silent success when no membership matched", async () => {
    h.setMemberRole.mockResolvedValueOnce(false);
    const res = await setMemberRoleAction("org-a", "user-1", "owner");
    expect(res).toEqual({ success: false, error: "That membership no longer exists." });
  });
});

describe("setPlatformRoleAction", () => {
  it("requires platform admin before touching the repo", async () => {
    h.requirePlatformAdmin.mockRejectedValueOnce(DENIED);
    await expect(setPlatformRoleAction("user-1", true)).rejects.toThrow();
    expect(h.setPlatformRole).not.toHaveBeenCalled();
  });

  it("grants platform admin to another user", async () => {
    const res = await setPlatformRoleAction("user-1", true);
    expect(res).toEqual({ success: true });
    expect(h.setPlatformRole).toHaveBeenCalledWith("user-1", "poc");
  });

  it("revokes platform admin from another user", async () => {
    const res = await setPlatformRoleAction("user-1", false);
    expect(res).toEqual({ success: true });
    expect(h.setPlatformRole).toHaveBeenCalledWith("user-1", null);
  });

  it("refuses to let the caller revoke their own platform admin access", async () => {
    const res = await setPlatformRoleAction("poc-1", false);
    expect(res).toEqual({
      success: false,
      error: "You can't revoke your own platform admin access here.",
    });
    expect(h.setPlatformRole).not.toHaveBeenCalled();
  });

  it("still lets the caller grant their own account POC (a no-op in practice)", async () => {
    const res = await setPlatformRoleAction("poc-1", true);
    expect(res).toEqual({ success: true });
    expect(h.setPlatformRole).toHaveBeenCalledWith("poc-1", "poc");
  });
});
