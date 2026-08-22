import { and, asc, count, eq, ilike, or } from "drizzle-orm";
import { OrgRole, type PlatformRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db/client";
import { member, organization, user } from "@/lib/db/schema";
import { withRetry } from "./utils";

const DEFAULT_LIMIT = 20;

export interface OrganizationSearchResult {
  id: string;
  name: string;
  slug: string;
}

export async function searchOrganizations(
  query: string,
  limit = DEFAULT_LIMIT
): Promise<OrganizationSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  return withRetry(() =>
    db
      .select({
        id: organization.id,
        name: organization.name,
        slug: organization.slug
      })
      .from(organization)
      .where(
        or(
          ilike(organization.name, `%${q}%`),
          ilike(organization.slug, `%${q}%`)
        )
      )
      .orderBy(asc(organization.name))
      .limit(limit)
  );
}

export interface OrganizationDetail {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  memberCount: number;
}

/** A single org plus its member count, for the POC console's detail card. */
export async function findOrganizationById(
  orgId: string
): Promise<OrganizationDetail | undefined> {
  const rows = await withRetry(() =>
    db
      .select({
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        createdAt: organization.createdAt,
        memberCount: count(member.id)
      })
      .from(organization)
      .leftJoin(member, eq(member.organizationId, organization.id))
      .where(eq(organization.id, orgId))
      .groupBy(
        organization.id,
        organization.name,
        organization.slug,
        organization.createdAt
      )
      .limit(1)
  );
  return rows[0];
}

export async function organizationExists(orgId: string): Promise<boolean> {
  const rows = await withRetry(() =>
    db
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, orgId))
      .limit(1)
  );
  return rows.length > 0;
}

export interface UserOrganization {
  id: string;
  name: string;
  slug: string;
}

export async function findUserOrganizations(
  userId: string,
  limit = DEFAULT_LIMIT
): Promise<UserOrganization[]> {
  return withRetry(() =>
    db
      .select({
        id: organization.id,
        name: organization.name,
        slug: organization.slug
      })
      .from(member)
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .where(eq(member.userId, userId))
      .orderBy(asc(organization.name))
      .limit(limit)
  );
}

export interface OrgMember {
  id: string;
  name: string;
  email: string;
  platformRole: PlatformRole | null;
  createdAt: Date;
  /** The user's role *in this org* (raw `member.role`; normalize before use). */
  role: string;
}

export async function searchOrgMembers(
  orgId: string,
  query: string,
  limit = DEFAULT_LIMIT
): Promise<OrgMember[]> {
  const q = query.trim();
  if (!q) return [];
  return withRetry(() =>
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        platformRole: user.platformRole,
        createdAt: user.createdAt,
        role: member.role
      })
      .from(member)
      .innerJoin(user, eq(member.userId, user.id))
      .where(
        and(
          eq(member.organizationId, orgId),
          or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`))
        )
      )
      .orderBy(asc(user.name))
      .limit(limit)
  );
}

/** How many owners `orgId` currently has — the last-owner guard in the POC console. */
export async function countOrgOwners(orgId: string): Promise<number> {
  const rows = await withRetry(() =>
    db
      .select({ owners: count(member.id) })
      .from(member)
      .where(
        and(eq(member.organizationId, orgId), eq(member.role, OrgRole.Owner))
      )
  );
  return rows[0]?.owners ?? 0;
}

/**
 * Change a user's role within an org they already belong to. Returns `false`
 * when no membership matched, so the caller can report a failure rather than a
 * silent success — the row can be gone if another admin changed it first.
 */
export async function setMemberRole(
  orgId: string,
  userId: string,
  role: OrgRole
): Promise<boolean> {
  const updated = await withRetry(() =>
    db
      .update(member)
      .set({ role })
      .where(and(eq(member.organizationId, orgId), eq(member.userId, userId)))
      .returning({ id: member.id })
  );
  return updated.length > 0;
}
