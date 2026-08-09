import { describe, expect, it } from "vitest";
import { statementsForOrgRole } from "../betterAuthRoles";
import { OrgRole } from "../permissions";

describe("statementsForOrgRole", () => {
  it("owner: OrgUpdate + MemberInvite map to organization:update and invitation/member:create", () => {
    expect(statementsForOrgRole(OrgRole.Owner)).toEqual({
      organization: ["update"],
      member: ["create"],
      invitation: ["create", "cancel"],
      team: [],
      ac: [],
    });
  });

  it("member: no OrgUpdate/MemberInvite maps to no statements at all", () => {
    expect(statementsForOrgRole(OrgRole.Member)).toEqual({
      organization: [],
      member: [],
      invitation: [],
      team: [],
      ac: [],
    });
  });
});
