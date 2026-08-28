import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { founderInvitation, organization } from "@/lib/db/schema";
import { withRetry } from "./utils";

/** Status values a `founder_invitation` row may hold. */
export const FounderInviteStatus = {
  Pending: "pending",
  Accepted: "accepted",
  Revoked: "revoked",
} as const;

export interface FounderInvitationDetail {
  id: string;
  email: string;
  name: string | null;
  suggestedOrgName: string | null;
  status: string;
  expiresAt: Date;
}

/** The id column is `uuid`; a non-UUID path segment would make Postgres reject the parameter and 500. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One invitation by its id — the id in a `/register/<token>` link. */
export async function findFounderInvitationById(
  id: string,
): Promise<FounderInvitationDetail | undefined> {
  if (!UUID_RE.test(id)) return undefined;
  const rows = await withRetry(() =>
    db
      .select({
        id: founderInvitation.id,
        email: founderInvitation.email,
        name: founderInvitation.name,
        suggestedOrgName: founderInvitation.suggestedOrgName,
        status: founderInvitation.status,
        expiresAt: founderInvitation.expiresAt,
      })
      .from(founderInvitation)
      .where(eq(founderInvitation.id, id))
      .limit(1),
  );
  return rows[0];
}

/** Half the sign-up gate; status and expiry filter here so the policy stays a pure boolean decision. */
export async function hasPendingFounderInvite(email: string): Promise<boolean> {
  const rows = await withRetry(() =>
    db
      .select({ id: founderInvitation.id })
      .from(founderInvitation)
      .where(
        and(
          eq(founderInvitation.email, email.toLowerCase()),
          eq(founderInvitation.status, FounderInviteStatus.Pending),
          gt(founderInvitation.expiresAt, new Date()),
        ),
      )
      .limit(1),
  );
  return rows.length > 0;
}

/** The grant is the invite's own state — accepted, not yet spent — so no flag is duplicated onto `user`. */
export async function hasUnspentOrgGrant(userId: string): Promise<boolean> {
  return Boolean(await findUnspentOrgGrant(userId));
}

/** The grant row itself, so /onboarding can pre-fill the POC's suggested org name. */
export async function findUnspentOrgGrant(
  userId: string,
): Promise<{ id: string; suggestedOrgName: string | null } | undefined> {
  const rows = await withRetry(() =>
    db
      .select({
        id: founderInvitation.id,
        suggestedOrgName: founderInvitation.suggestedOrgName,
      })
      .from(founderInvitation)
      .where(
        and(
          eq(founderInvitation.acceptedUserId, userId),
          eq(founderInvitation.status, FounderInviteStatus.Accepted),
          isNull(founderInvitation.organizationId),
        ),
      )
      .limit(1),
  );
  return rows[0];
}

/** Compare-and-set on `pending`, so a replayed register link cannot mint a second org grant. */
export async function markFounderInvitationAccepted(
  id: string,
  userId: string,
): Promise<boolean> {
  const claimed = await withRetry(() =>
    db
      .update(founderInvitation)
      .set({ status: FounderInviteStatus.Accepted, acceptedUserId: userId })
      .where(
        and(
          eq(founderInvitation.id, id),
          eq(founderInvitation.status, FounderInviteStatus.Pending),
          gt(founderInvitation.expiresAt, new Date()),
        ),
      )
      .returning({ id: founderInvitation.id }),
  );
  return claimed.length > 0;
}

/** Spends the grant. Only stamps a row with no org, so a second org can't claim the same invite. */
export async function markOrgCreated(userId: string, orgId: string): Promise<void> {
  await withRetry(() =>
    db
      .update(founderInvitation)
      .set({ organizationId: orgId })
      .where(
        and(
          eq(founderInvitation.acceptedUserId, userId),
          eq(founderInvitation.status, FounderInviteStatus.Accepted),
          isNull(founderInvitation.organizationId),
        ),
      ),
  );
}

/** 7 days — longer than a teammate invite, since a founder may sit on it over a weekend. */
export const FOUNDER_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Issue an invitation. The platform-admin gate lives in the action, not here. */
export async function createFounderInvitation(input: {
  email: string;
  name: string | null;
  suggestedOrgName: string | null;
  invitedByUserId: string;
}): Promise<{ id: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + FOUNDER_INVITE_TTL_MS);
  const rows = await withRetry(() =>
    db
      .insert(founderInvitation)
      .values({
        email: input.email.toLowerCase(),
        name: input.name,
        suggestedOrgName: input.suggestedOrgName,
        status: FounderInviteStatus.Pending,
        expiresAt,
        invitedByUserId: input.invitedByUserId,
      })
      .returning({ id: founderInvitation.id }),
  );
  return { id: rows[0].id, expiresAt };
}

/** Only revokes a pending row: an accepted invite must stay accepted, since an account exists behind it. */
export async function revokeFounderInvitation(id: string): Promise<boolean> {
  const revoked = await withRetry(() =>
    db
      .update(founderInvitation)
      .set({ status: FounderInviteStatus.Revoked })
      .where(
        and(
          eq(founderInvitation.id, id),
          eq(founderInvitation.status, FounderInviteStatus.Pending),
        ),
      )
      .returning({ id: founderInvitation.id }),
  );
  return revoked.length > 0;
}

/** Push a pending invitation's expiry out again, for a resend. */
export async function refreshFounderInvitationExpiry(
  id: string,
  expiresAt: Date,
): Promise<boolean> {
  const updated = await withRetry(() =>
    db
      .update(founderInvitation)
      .set({ expiresAt })
      .where(
        and(
          eq(founderInvitation.id, id),
          eq(founderInvitation.status, FounderInviteStatus.Pending),
        ),
      )
      .returning({ id: founderInvitation.id }),
  );
  return updated.length > 0;
}

export interface FounderInvitationListRow {
  id: string;
  email: string;
  name: string | null;
  suggestedOrgName: string | null;
  status: string;
  expiresAt: Date;
  createdAt: Date;
  organizationId: string | null;
  organizationName: string | null;
}

/** Recent invitations for the POC console, newest first. */
export async function listRecentFounderInvitations(
  limit = 25,
): Promise<FounderInvitationListRow[]> {
  return withRetry(() =>
    db
      .select({
        id: founderInvitation.id,
        email: founderInvitation.email,
        name: founderInvitation.name,
        suggestedOrgName: founderInvitation.suggestedOrgName,
        status: founderInvitation.status,
        expiresAt: founderInvitation.expiresAt,
        createdAt: founderInvitation.createdAt,
        organizationId: founderInvitation.organizationId,
        organizationName: organization.name,
      })
      .from(founderInvitation)
      .leftJoin(organization, eq(organization.id, founderInvitation.organizationId))
      .orderBy(desc(founderInvitation.createdAt))
      .limit(limit),
  );
}
