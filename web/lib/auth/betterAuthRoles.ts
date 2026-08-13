import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";
import { OrgRole, Permission, ROLE_PERMISSIONS } from "./permissions";

const ac = createAccessControl(defaultStatements);

export function statementsForOrgRole(role: OrgRole) {
  const permissions = ROLE_PERMISSIONS[role];
  const canUpdateOrg = permissions.includes(Permission.OrgUpdate);
  const canInvite = permissions.includes(Permission.MemberInvite);
  return {
    organization: canUpdateOrg ? (["update"] as const) : ([] as const),
    member: canInvite ? (["create"] as const) : ([] as const),
    invitation: canInvite ? (["create", "cancel"] as const) : ([] as const),
    team: [] as const,
    ac: [] as const,
  };
}

export const ownerRole = ac.newRole(statementsForOrgRole(OrgRole.Owner));
export const memberRole = ac.newRole(statementsForOrgRole(OrgRole.Member));

export { ac };
