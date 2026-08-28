import { describe, expect, it } from "vitest";
import {
  ALL_PERMISSIONS,
  can,
  hasPermission,
  normalizeOrgRole,
  OrgRole,
  Permission,
  PlatformRole,
  ROLE_PERMISSIONS,
} from "../permissions";

const MATRIX: Record<Permission, Record<OrgRole, boolean>> = {
  [Permission.RoleRead]: { [OrgRole.Owner]: true, [OrgRole.Member]: true },
  [Permission.RoleCreate]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.RoleUpdate]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.RoleDelete]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.CandidateRead]: { [OrgRole.Owner]: true, [OrgRole.Member]: true },
  [Permission.CandidateCreate]: { [OrgRole.Owner]: false, [OrgRole.Member]: false },
  [Permission.CandidateUpdate]: { [OrgRole.Owner]: false, [OrgRole.Member]: false },
  [Permission.EvaluationCreate]: { [OrgRole.Owner]: false, [OrgRole.Member]: false },
  [Permission.EvaluationDecide]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.OrgUpdate]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.MemberRead]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.MemberInvite]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.MemberRemove]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
  [Permission.MemberRoleUpdate]: { [OrgRole.Owner]: true, [OrgRole.Member]: false },
};

describe("can — the role x permission matrix", () => {
  for (const permission of ALL_PERMISSIONS) {
    for (const role of [OrgRole.Owner, OrgRole.Member]) {
      const expected = MATRIX[permission][role];
      it(`${role} ${expected ? "can" : "cannot"} ${permission}`, () => {
        expect(can(role, permission)).toBe(expected);
      });
    }
  }
});

describe("POC — the platform system administrator", () => {
  it("holds every permission in the enum, by construction", () => {
    expect(ROLE_PERMISSIONS[PlatformRole.Poc]).toEqual(ALL_PERMISSIONS);
  });

  it("can() is true for every permission", () => {
    for (const permission of ALL_PERMISSIONS) {
      expect(can(PlatformRole.Poc, permission)).toBe(true);
    }
  });
});

describe("exhaustiveness", () => {
  it("every Permission member appears in the matrix (nothing silently ungoverned)", () => {
    expect(Object.keys(MATRIX).sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  it("every Role has an entry in ROLE_PERMISSIONS", () => {
    for (const role of [...Object.values(OrgRole), ...Object.values(PlatformRole)]) {
      expect(ROLE_PERMISSIONS[role]).toBeDefined();
    }
  });
});

describe("hasPermission", () => {
  it("checks a plain permission list the same way can() checks a role", () => {
    const perms = ROLE_PERMISSIONS[OrgRole.Member];
    expect(hasPermission(perms, Permission.RoleRead)).toBe(true);
    expect(hasPermission(perms, Permission.RoleCreate)).toBe(false);
  });
});

describe("normalizeOrgRole", () => {
  it("passes through known tenant roles", () => {
    expect(normalizeOrgRole("owner")).toBe(OrgRole.Owner);
    expect(normalizeOrgRole("member")).toBe(OrgRole.Member);
  });

  it("degrades Better Auth's legacy 'admin' to the least-privileged role", () => {
    expect(normalizeOrgRole("admin")).toBe(OrgRole.Member);
  });

  it("degrades 'poc' — platform roles are never valid member.role values", () => {
    expect(normalizeOrgRole("poc")).toBe(OrgRole.Member);
  });

  it("degrades null/undefined/empty/garbage to the least-privileged role", () => {
    expect(normalizeOrgRole(null)).toBe(OrgRole.Member);
    expect(normalizeOrgRole(undefined)).toBe(OrgRole.Member);
    expect(normalizeOrgRole("")).toBe(OrgRole.Member);
    expect(normalizeOrgRole("superuser")).toBe(OrgRole.Member);
  });
});
