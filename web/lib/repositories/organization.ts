import { and, asc, count, desc, eq, gt, ilike, or } from "drizzle-orm";
import { OrgRole, type PlatformRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db/client";
import { invitation, member, organization, session, user } from "@/lib/db/schema";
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

export interface InvitationDetail {
  id: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: Date;
  organizationId: string;
  organizationName: string;
  inviterName: string;
}

/** Invitation plus org and inviter names. `undefined` for an unknown id — a stale link is normal, not a 404. */
export async function findInvitationDetailById(
  invitationId: string,
): Promise<InvitationDetail | undefined> {
  const rows = await withRetry(() =>
    db
      .select({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        organizationId: invitation.organizationId,
        organizationName: organization.name,
        inviterName: user.name,
      })
      .from(invitation)
      .innerJoin(organization, eq(organization.id, invitation.organizationId))
      .innerJoin(user, eq(user.id, invitation.inviterId))
      .where(eq(invitation.id, invitationId))
      .limit(1),
  );
  return rows[0];
}

/** No transactions on the Data API, so the compare-and-set on `pending` is what stops two accepts creating two memberships. */
export async function acceptInvitationForUser(input: {
  invitationId: string;
  userId: string;
  organizationId: string;
  role: OrgRole;
}): Promise<boolean> {
  const claimed = await withRetry(() =>
    db
      .update(invitation)
      .set({ status: "accepted" })
      .where(and(eq(invitation.id, input.invitationId), eq(invitation.status, "pending")))
      .returning({ id: invitation.id }),
  );
  if (claimed.length === 0) return false;

  await withRetry(() =>
    db.insert(member).values({
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      createdAt: new Date(),
    }),
  );
  return true;
}

/** signUpEmail creates the session before the membership exists, so the session.create hook has nothing to default from. */
export async function setActiveOrgForAllUserSessions(
  userId: string,
  orgId: string,
): Promise<void> {
  await withRetry(() =>
    db
      .update(session)
      .set({ activeOrganizationId: orgId })
      .where(eq(session.userId, userId)),
  );
}

/** The other half of the sign-up gate; status and expiry filter here, not in the policy. */
export async function hasPendingMemberInvite(email: string): Promise<boolean> {
  const rows = await withRetry(() =>
    db
      .select({ id: invitation.id })
      .from(invitation)
      .where(
        and(
          eq(invitation.email, email.toLowerCase()),
          eq(invitation.status, "pending"),
          gt(invitation.expiresAt, new Date()),
        ),
      )
      .limit(1),
  );
  return rows.length > 0;
}

export interface OrgMemberRow {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  /** Raw `member.role` — normalize before use. */
  role: string;
  isPlatformAdmin: boolean;
  joinedAt: Date;
}

/** Full list, unlike `searchOrgMembers` — a customer team is small enough not to need paging. */
export async function listOrgMembers(orgId: string): Promise<OrgMemberRow[]> {
  return withRetry(() =>
    db
      .select({
        userId: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: member.role,
        platformRole: user.platformRole,
        joinedAt: member.createdAt,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(eq(member.organizationId, orgId))
      .orderBy(asc(member.createdAt))
      .then((rows) =>
        rows.map(({ platformRole, ...row }) => ({
          ...row,
          isPlatformAdmin: platformRole !== null,
        })),
      ),
  );
}

export interface PendingInvitationRow {
  id: string;
  email: string;
  role: string | null;
  expiresAt: Date;
  inviterName: string;
}

/** Expired ones are excluded — they can't be accepted, so listing them as pending would be a lie. */
export async function listPendingInvitations(
  orgId: string,
): Promise<PendingInvitationRow[]> {
  return withRetry(() =>
    db
      .select({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
        inviterName: user.name,
      })
      .from(invitation)
      .innerJoin(user, eq(user.id, invitation.inviterId))
      .where(
        and(
          eq(invitation.organizationId, orgId),
          eq(invitation.status, "pending"),
          gt(invitation.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(invitation.createdAt)),
  );
}

/** `false` when no row matched, so the caller reports a real failure rather than a silent success. */
export async function removeMember(orgId: string, userId: string): Promise<boolean> {
  const removed = await withRetry(() =>
    db
      .delete(member)
      .where(and(eq(member.organizationId, orgId), eq(member.userId, userId)))
      .returning({ id: member.id }),
  );
  return removed.length > 0;
}

/** NOT a blanket revoke: a multi-org user removed from org A must keep their org B sessions. */
export async function detachSessionsFromOrg(orgId: string, userId: string): Promise<void> {
  await withRetry(() =>
    db
      .update(session)
      .set({ activeOrganizationId: null })
      .where(and(eq(session.userId, userId), eq(session.activeOrganizationId, orgId))),
  );
}

/** Org-scoped, so an owner can only cancel their own tenant's invitations. */
export async function cancelInvitation(orgId: string, invitationId: string): Promise<boolean> {
  const cancelled = await withRetry(() =>
    db
      .update(invitation)
      .set({ status: "canceled" })
      .where(
        and(
          eq(invitation.id, invitationId),
          eq(invitation.organizationId, orgId),
          eq(invitation.status, "pending"),
        ),
      )
      .returning({ id: invitation.id }),
  );
  return cancelled.length > 0;
}

/** Push a pending invitation's expiry out again, for a resend. Scoped by org. */
export async function refreshInvitationExpiry(
  orgId: string,
  invitationId: string,
  expiresAt: Date,
): Promise<boolean> {
  const updated = await withRetry(() =>
    db
      .update(invitation)
      .set({ expiresAt })
      .where(
        and(
          eq(invitation.id, invitationId),
          eq(invitation.organizationId, orgId),
          eq(invitation.status, "pending"),
        ),
      )
      .returning({ id: invitation.id }),
  );
  return updated.length > 0;
}
