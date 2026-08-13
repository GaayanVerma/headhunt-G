import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { member } from "@/lib/db/schema";
import { withRetry } from "@/lib/repositories/utils";
import { normalizeOrgRole, PlatformRole, type Role } from "./permissions";

export function platformRoleFromUser(
  user: { platformRole?: string | null } | null | undefined,
): PlatformRole | null {
  return user?.platformRole === PlatformRole.Poc ? PlatformRole.Poc : null;
}

/** The effective role for a request: platform role wins over any tenant
 *  membership, so a POC never needs a membership row to act on an org. */
export function resolveRole(
  platformRole: PlatformRole | null,
  orgRole: string | null | undefined,
): Role {
  return platformRole ?? normalizeOrgRole(orgRole);
}

/** The caller's tenant role in `orgId`, or `undefined` if they have no
 *  membership row there. Skip calling this for a platform admin — they don't
 *  need a membership to act on any org, and the row won't exist. */
export async function lookupMemberRole(
  orgId: string,
  userId: string,
): Promise<string | undefined> {
  const rows = await withRetry(() =>
    db
      .select({ role: member.role })
      .from(member)
      .where(and(eq(member.organizationId, orgId), eq(member.userId, userId)))
      .limit(1),
  );
  return rows[0]?.role;
}
