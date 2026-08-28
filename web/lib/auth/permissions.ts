/**
 * The single source of truth for role-based access control
 *
 * Zero imports, zero I/O — safe to import from client components, so a page's
 * server-rendered `permissions` prop and its client children share exactly one
 * `can()` implementation.
 */

/** Every gated capability in the product. String-valued so logs/errors read
 *  cleanly and the value survives a client/server prop boundary untouched. */
export enum Permission {
  RoleRead = "role:read",
  RoleCreate = "role:create",
  RoleUpdate = "role:update",
  RoleDelete = "role:delete",
  CandidateRead = "candidate:read",
  CandidateCreate = "candidate:create",
  CandidateUpdate = "candidate:update",
  EvaluationCreate = "evaluation:create",
  EvaluationDecide = "evaluation:decide",
  OrgUpdate = "org:update",
  MemberRead = "member:read",
  MemberInvite = "member:invite",
  MemberRemove = "member:remove",
  MemberRoleUpdate = "member:role:update",
}

/** Tenant roles — the only values `member.role` may ever hold. */
export enum OrgRole {
  Owner = "owner",
  Member = "member",
}

/** Platform roles — held on `user.platform_role`, independent of any org
 *  membership. Not assignable through any org/invite flow. */
export enum PlatformRole {
  Poc = "poc",
}

/** The effective role a request is evaluated under. */
export type Role = OrgRole | PlatformRole;

/** Every permission that exists. POC (the system administrator) is granted
 *  this whole list by construction (see ROLE_PERMISSIONS below), so a
 *  permission added later can never be forgotten for the platform role. */
export const ALL_PERMISSIONS: readonly Permission[] = Object.values(Permission);

/**
 * The single source of truth for what each role can do. Changing a role's
 * access is a one-line edit here plus the mirrored table in
 * permissions.test.ts — nowhere else in the codebase names a role.
 *
 * POC maps to `ALL_PERMISSIONS` by construction, not by enumeration.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [PlatformRole.Poc]: ALL_PERMISSIONS,

  [OrgRole.Owner]: [
    Permission.RoleRead,
    Permission.RoleCreate,
    Permission.RoleUpdate,
    Permission.RoleDelete,
    Permission.CandidateRead,
    Permission.OrgUpdate,
    Permission.MemberRead,
    Permission.MemberInvite,
    Permission.MemberRemove,
    Permission.MemberRoleUpdate,
    Permission.EvaluationDecide,
  ],

  [OrgRole.Member]: [Permission.RoleRead, Permission.CandidateRead],
};

/** Does `role` hold `permission`? Pure and synchronous — the one function
 *  every call site (server or client) asks. */
export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Same check against a plain permission list — what a client component
 *  receives as a prop from its server parent (no `can()`/role on the wire). */
export function hasPermission(
  permissions: readonly Permission[],
  permission: Permission,
): boolean {
  return permissions.includes(permission);
}

const ORG_ROLE_VALUES: readonly string[] = Object.values(OrgRole);

/**
 * Normalize a stored `member.role` value to a known `OrgRole`. Unknown/legacy
 * values — including Better Auth's built-in "admin" — degrade to the
 * least-privileged tenant role. Never throws: a bad row must not 500 a page.
 */
export function normalizeOrgRole(value: string | null | undefined): OrgRole {
  return ORG_ROLE_VALUES.includes(value ?? "") ? (value as OrgRole) : OrgRole.Member;
}
