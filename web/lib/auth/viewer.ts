import { cache } from "react";
import { forbidden, redirect } from "next/navigation";
import {
  ALL_PERMISSIONS,
  type Permission,
  PlatformRole,
  ROLE_PERMISSIONS,
  type Role,
} from "@/lib/auth/permissions";
import { lookupMemberRole, platformRoleFromUser, resolveRole } from "@/lib/auth/role-resolution";
import { getCurrentOrgId, getSession } from "@/lib/auth/session";

export interface Viewer {
  userId: string;
  orgId: string;
  role: Role;
  isPlatformAdmin: boolean;
  /** Serializable — pass straight through as a prop to a client component. */
  permissions: readonly Permission[];
  can(permission: Permission): boolean;
}

export const getViewer = cache(async (): Promise<Viewer> => {
  const orgId = await getCurrentOrgId(); // redirects if unauthenticated / no active org
  const session = await getSession(); // cached — already resolved by getCurrentOrgId above
  const userId = session!.user.id;

  const platformRole = platformRoleFromUser(session!.user);
  const orgRole = platformRole ? undefined : await lookupMemberRole(orgId, userId);
  const role = resolveRole(platformRole, orgRole);

  const permissions: readonly Permission[] =
    !platformRole && orgRole === undefined ? [] : ROLE_PERMISSIONS[role];

  return {
    userId,
    orgId,
    role,
    isPlatformAdmin: role === PlatformRole.Poc,
    permissions,
    can: (permission) => permissions.includes(permission),
  };
});


export async function requirePermission(permission: Permission): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer.can(permission)) forbidden();
  return viewer;
}

export type AuthorizationResult =
  | { ok: true; viewer: Viewer }
  | { ok: false; error: string };

const DENIED_MESSAGE = "You don't have permission to do that.";

export async function authorize(permission: Permission): Promise<AuthorizationResult> {
  const viewer = await getViewer();
  if (!viewer.can(permission)) return { ok: false, error: DENIED_MESSAGE };
  return { ok: true, viewer };
}

/**
 * Platform-level gate, independent of any active org — for
 * the org switcher, which a POC needs precisely because they have no
 * membership row anywhere to default an active org from. Redirects to
 * /login when unauthenticated; 403s via forbidden() when authenticated but
 * not a platform admin.
 */
export async function requirePlatformAdmin(): Promise<{ userId: string }> {
  const session = await getSession();
  if (!session?.session) redirect("/login");
  if (!platformRoleFromUser(session.user)) forbidden();
  return { userId: session.user.id };
}

/** For assertions/derivations that need the full permission catalogue at hand
 *  (e.g. a test proving POC's grant covers every permission in existence). */
export { ALL_PERMISSIONS };
