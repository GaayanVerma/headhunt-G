import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  getCurrentOrgId: vi.fn(),
  getSession: vi.fn(),
  lookupMemberRole: vi.fn(),
  forbidden: vi.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;403");
  }),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentOrgId: h.getCurrentOrgId,
  getSession: h.getSession,
}));

vi.mock("@/lib/auth/role-resolution", () => ({
  lookupMemberRole: h.lookupMemberRole,
  platformRoleFromUser: (user: { platformRole?: string | null } | null | undefined) =>
    user?.platformRole === "poc" ? "poc" : null,
  resolveRole: (platformRole: string | null, orgRole: string | null | undefined) =>
    platformRole ?? (orgRole === "owner" ? "owner" : "member"),
}));
vi.mock("next/navigation", () => ({ forbidden: h.forbidden }));

import { OrgRole, Permission, PlatformRole } from "../permissions";
import { authorize, getViewer, requirePermission } from "../viewer";

function session(user: Record<string, unknown>) {
  return { session: { id: "s1" }, user: { id: "u1", ...user } };
}

describe("getViewer", () => {
  beforeEach(() => {
    h.getCurrentOrgId.mockReset();
    h.getSession.mockReset();
    h.lookupMemberRole.mockReset();
    h.forbidden.mockClear();
  });

  it("resolves a tenant owner from the member row, with one membership lookup", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("owner");

    const viewer = await getViewer();

    expect(viewer.role).toBe(OrgRole.Owner);
    expect(viewer.isPlatformAdmin).toBe(false);
    expect(viewer.can(Permission.RoleCreate)).toBe(true);
    expect(viewer.can(Permission.CandidateUpdate)).toBe(false);
    expect(h.lookupMemberRole).toHaveBeenCalledWith("org-a", "u1");
  });

  it("resolves a member with only read permissions", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("member");

    const viewer = await getViewer();

    expect(viewer.role).toBe(OrgRole.Member);
    expect(viewer.can(Permission.CandidateRead)).toBe(true);
    expect(viewer.can(Permission.RoleCreate)).toBe(false);
  });

  it("resolves a platform admin (POC) WITHOUT a membership lookup", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({ platformRole: "poc" }));

    const viewer = await getViewer();

    expect(viewer.role).toBe(PlatformRole.Poc);
    expect(viewer.isPlatformAdmin).toBe(true);
    expect(viewer.can(Permission.CandidateUpdate)).toBe(true);
    expect(viewer.can(Permission.MemberInvite)).toBe(true);
    expect(h.lookupMemberRole).not.toHaveBeenCalled();
  });

  it("platform role wins even if a stale membership row also exists", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({ platformRole: "poc" }));

    const viewer = await getViewer();
    expect(viewer.role).toBe(PlatformRole.Poc);
    expect(h.lookupMemberRole).not.toHaveBeenCalled();
  });

  it("degrades an unrecognized/legacy member role to Member", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("admin");

    const viewer = await getViewer();
    expect(viewer.role).toBe(OrgRole.Member);
    expect(viewer.can(Permission.CandidateRead)).toBe(true);
  });

  it("grants NO permissions when there is no membership row and no platform role", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue(undefined);

    const viewer = await getViewer();

    expect(viewer.permissions).toEqual([]);
    expect(viewer.isPlatformAdmin).toBe(false);
    for (const permission of Object.values(Permission)) {
      expect(viewer.can(permission)).toBe(false);
    }
  });

  it("403s an outsider on a permission every real member would hold", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue(undefined);

    await expect(requirePermission(Permission.RoleRead)).rejects.toThrow();
    expect(h.forbidden).toHaveBeenCalledTimes(1);
  });
});

describe("requirePermission", () => {
  beforeEach(() => {
    h.getCurrentOrgId.mockReset();
    h.getSession.mockReset();
    h.lookupMemberRole.mockReset();
    h.forbidden.mockClear();
  });

  it("returns the viewer when the permission is held", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("owner");

    const viewer = await requirePermission(Permission.RoleCreate);
    expect(viewer.role).toBe(OrgRole.Owner);
    expect(h.forbidden).not.toHaveBeenCalled();
  });

  it("calls next/navigation forbidden() when the permission is missing", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("member");

    await expect(requirePermission(Permission.RoleCreate)).rejects.toThrow();
    expect(h.forbidden).toHaveBeenCalledTimes(1);
  });
});

describe("authorize", () => {
  beforeEach(() => {
    h.getCurrentOrgId.mockReset();
    h.getSession.mockReset();
    h.lookupMemberRole.mockReset();
  });

  it("returns ok:true with the viewer when the permission is held", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("owner");

    const result = await authorize(Permission.RoleUpdate);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.viewer.orgId).toBe("org-a");
  });

  it("returns ok:false without throwing when the permission is missing", async () => {
    h.getCurrentOrgId.mockResolvedValue("org-a");
    h.getSession.mockResolvedValue(session({}));
    h.lookupMemberRole.mockResolvedValue("member");

    const result = await authorize(Permission.CandidateUpdate);
    expect(result).toEqual({ ok: false, error: expect.any(String) });
  });
});
