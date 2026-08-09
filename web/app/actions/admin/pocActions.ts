"use server";

import { normalizeOrgRole, OrgRole, PlatformRole } from "@/lib/auth/permissions";
import { lookupMemberRole } from "@/lib/auth/role-resolution";
import { requirePlatformAdmin } from "@/lib/auth/viewer";
import {
  countOrgOwners,
  findOrganizationById,
  searchOrganizations,
  searchOrgMembers,
  setMemberRole,
} from "@/lib/repositories/organization";
import { setPlatformRole } from "@/lib/repositories/user";
import { setMemberRoleSchema } from "@/lib/validation/forms";

const dateFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "short", day: "numeric" });

export type ActionResult<T> = { success: true; data: T } | { success: false; error: string };
export type AdminActionResult = { success: true } | { success: false; error: string };

const READ_FAILED = "Couldn't load that. Please try again.";
const WRITE_FAILED = "Couldn't save that. Please try again.";

export interface OrgSummary {
  id: string;
  name: string;
  slug: string;
}

export interface OrgDetail extends OrgSummary {
  memberCount: number;
  createdAt: string;
}

export interface MemberSummary {
  id: string;
  name: string;
  email: string;
  /** Normalized — a legacy/unknown stored value degrades to Member. */
  role: OrgRole;
  isPlatformAdmin: boolean;
  joinedAt: string;
}

export async function searchOrganizationsAction(query: string): Promise<ActionResult<OrgSummary[]>> {
  await requirePlatformAdmin();
  try {
    const rows = await searchOrganizations(query);
    return { success: true, data: rows };
  } catch {
    return { success: false, error: READ_FAILED };
  }
}

export async function openOrganizationAction(orgId: string): Promise<ActionResult<OrgDetail>> {
  await requirePlatformAdmin();
  try {
    const org = await findOrganizationById(orgId);
    if (!org) return { success: false, error: "That organization no longer exists." };
    return {
      success: true,
      data: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        memberCount: org.memberCount,
        createdAt: dateFmt.format(new Date(org.createdAt)),
      },
    };
  } catch {
    return { success: false, error: READ_FAILED };
  }
}

export async function searchOrgMembersAction(
  orgId: string,
  query: string,
): Promise<ActionResult<MemberSummary[]>> {
  await requirePlatformAdmin();
  try {
    const rows = await searchOrgMembers(orgId, query);
    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        role: normalizeOrgRole(row.role),
        isPlatformAdmin: row.platformRole === PlatformRole.Poc,
        joinedAt: dateFmt.format(new Date(row.createdAt)),
      })),
    };
  } catch {
    return { success: false, error: READ_FAILED };
  }
}

/**
 * Change a user's role within an org they already belong to. Platform-level gate
 * — org-independent, matching `switchOrgAction`, not the org-scoped `Permission`
 * system.
 */
export async function setMemberRoleAction(
  orgId: string,
  userId: string,
  role: unknown,
): Promise<AdminActionResult> {
  await requirePlatformAdmin();

  const parsed = setMemberRoleSchema.safeParse({ role });
  if (!parsed.success) return { success: false, error: "Invalid role." };
  const next = parsed.data.role;

  try {
    /**
     * Never leave an org without an owner. Nothing else in the product can
     * promote one — Better Auth's `updateMemberRole` is closed to owners (they
     * hold `member:create` only), so this console is the sole role-write path.
     * Demoting the last owner would strip the tenant of invites, org rename and
     * role management until a platform admin noticed and undid it.
     */
    if (next !== OrgRole.Owner) {
      const [current, owners] = await Promise.all([
        lookupMemberRole(orgId, userId),
        countOrgOwners(orgId),
      ]);
      if (normalizeOrgRole(current) === OrgRole.Owner && owners <= 1) {
        return {
          success: false,
          error: "This is the organization's only owner. Promote someone else first.",
        };
      }
    }

    const updated = await setMemberRole(orgId, userId, next);
    if (!updated) {
      return { success: false, error: "That membership no longer exists." };
    }
    return { success: true };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}

export async function setPlatformRoleAction(userId: string, grant: boolean): Promise<AdminActionResult> {
  const { userId: callerId } = await requirePlatformAdmin();

  if (!grant && userId === callerId) {
    return { success: false, error: "You can't revoke your own platform admin access here." };
  }

  try {
    await setPlatformRole(userId, grant ? PlatformRole.Poc : null);
    return { success: true };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}
