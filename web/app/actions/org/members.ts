"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { normalizeOrgRole, OrgRole, Permission } from "@/lib/auth/permissions";
import { lookupMemberRole } from "@/lib/auth/role-resolution";
import { getActiveOrganization, getCurrentUser } from "@/lib/auth/session";
import { authorize } from "@/lib/auth/viewer";
import { sendEmail } from "@/lib/email/send";
import { memberInvitationEmail } from "@/lib/email/templates";
import { invitationUrl } from "@/lib/email/urls";
import {
  cancelInvitation,
  countOrgOwners,
  findInvitationDetailById,
  detachSessionsFromOrg,
  refreshInvitationExpiry,
  removeMember,
  setMemberRole,
} from "@/lib/repositories/organization";
import { inviteMemberSchema, setMemberRoleSchema } from "@/lib/validation/forms";

export type MemberActionResult = { success: true } | { success: false; error: string };

const MEMBERS_PATH = "/settings/organization/members";
const WRITE_FAILED = "Couldn't save that. Please try again.";
const LAST_OWNER =
  "This is the organization's only owner. Make someone else an owner first.";
/** Matches Better Auth's default `invitationExpiresIn` (48h). */
const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export interface InviteMemberSuccess {
  success: true;
  email: string;
  /** Always returned — the only way in when `delivered` is false. */
  acceptUrl: string;
  delivered: boolean;
}

export type InviteMemberResult = InviteMemberSuccess | { success: false; error: string };

const INVITE_FAILED = "Couldn't create that invitation. Please try again.";

/** RBAC: member:invite */
export async function inviteMemberAction(formData: FormData): Promise<InviteMemberResult> {
  const gate = await authorize(Permission.MemberInvite);
  if (!gate.ok) return { success: false, error: gate.error };

  const parsed = inviteMemberSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Enter a valid email." };
  }
  const email = parsed.data.email;

  const [org, inviter] = await Promise.all([getActiveOrganization(), getCurrentUser()]);
  if (!org || !inviter) return { success: false, error: INVITE_FAILED };

  let invitationId: string;
  let expiresAt: Date;
  try {
    const invitation = await auth.api.createInvitation({
      body: { email, role: OrgRole.Member },
      headers: await headers(),
    });
    invitationId = invitation.id;
    expiresAt = new Date(invitation.expiresAt);
  } catch (error) {
    // Better Auth reports "already a member" / "already invited" this way.
    const message = error instanceof Error ? error.message : "";
    return { success: false, error: message || INVITE_FAILED };
  }

  const acceptUrl = invitationUrl(invitationId);
  const mail = memberInvitationEmail({
    orgName: org.name,
    inviterName: inviter.name,
    acceptUrl,
    expiresAt,
  });
  // The invitation row is already committed — a failed send must not undo it.
  const { delivered } = await sendEmail({ to: email, ...mail });

  return { success: true, email, acceptUrl, delivered };
}


/** RBAC: member:invite. Org-scoped in the repo, so another tenant's id matches nothing. */
export async function cancelInvitationAction(
  invitationId: string,
): Promise<MemberActionResult> {
  const gate = await authorize(Permission.MemberInvite);
  if (!gate.ok) return { success: false, error: gate.error };

  try {
    const cancelled = await cancelInvitation(gate.viewer.orgId, invitationId);
    if (!cancelled) {
      return { success: false, error: "That invitation is no longer pending." };
    }
    revalidatePath(MEMBERS_PATH);
    return { success: true };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}

/** RBAC: member:invite. Reuses the row, so the link already in the invitee's inbox keeps working. */
export async function resendInvitationAction(
  invitationId: string,
): Promise<MemberActionResult> {
  const gate = await authorize(Permission.MemberInvite);
  if (!gate.ok) return { success: false, error: gate.error };

  const invitation = await findInvitationDetailById(invitationId);
  // The org check is what stops an owner resending another tenant's invite.
  if (!invitation || invitation.organizationId !== gate.viewer.orgId) {
    return { success: false, error: "That invitation no longer exists." };
  }
  if (invitation.status !== "pending") {
    return { success: false, error: "That invitation is no longer pending." };
  }

  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);
  try {
    const refreshed = await refreshInvitationExpiry(
      gate.viewer.orgId,
      invitationId,
      expiresAt,
    );
    if (!refreshed) {
      return { success: false, error: "That invitation is no longer pending." };
    }
  } catch {
    return { success: false, error: WRITE_FAILED };
  }

  const mail = memberInvitationEmail({
    orgName: invitation.organizationName,
    inviterName: invitation.inviterName,
    acceptUrl: invitationUrl(invitationId),
    expiresAt,
  });
  const { delivered } = await sendEmail({ to: invitation.email, ...mail });
  // The expiry is already extended, so refresh either way or the list shows a stale date.
  revalidatePath(MEMBERS_PATH);
  if (!delivered) {
    return { success: false, error: "Couldn't send the email. The invite link still works." };
  }
  return { success: true };
}

/** RBAC: member:remove. Guards: not self, not the last owner, must be in the caller's own org. */
export async function removeMemberAction(userId: string): Promise<MemberActionResult> {
  const gate = await authorize(Permission.MemberRemove);
  if (!gate.ok) return { success: false, error: gate.error };
  const { orgId, userId: callerId } = gate.viewer;

  if (userId === callerId) {
    return { success: false, error: "You can't remove yourself from the organization." };
  }

  try {
    const targetRole = await lookupMemberRole(orgId, userId);
    if (targetRole === undefined) {
      return { success: false, error: "That person is no longer in this organization." };
    }
    if (normalizeOrgRole(targetRole) === OrgRole.Owner && (await countOrgOwners(orgId)) <= 1) {
      return { success: false, error: LAST_OWNER };
    }

    const removed = await removeMember(orgId, userId);
    if (!removed) {
      return { success: false, error: "That person is no longer in this organization." };
    }
    // Cuts access to this org only, leaving their sessions for any other org.
    await detachSessionsFromOrg(orgId, userId);

    revalidatePath(MEMBERS_PATH);
    return { success: true };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}

/** RBAC: member:role:update. Not Better Auth's endpoint, so the last-owner guard actually applies. */
export async function updateMemberRoleAction(
  userId: string,
  role: unknown,
): Promise<MemberActionResult> {
  const gate = await authorize(Permission.MemberRoleUpdate);
  if (!gate.ok) return { success: false, error: gate.error };
  const { orgId } = gate.viewer;

  const parsed = setMemberRoleSchema.safeParse({ role });
  if (!parsed.success) return { success: false, error: "Invalid role." };
  const next = parsed.data.role;

  try {
    const currentRole = await lookupMemberRole(orgId, userId);
    if (currentRole === undefined) {
      return { success: false, error: "That person is no longer in this organization." };
    }
    if (
      next !== OrgRole.Owner &&
      normalizeOrgRole(currentRole) === OrgRole.Owner &&
      (await countOrgOwners(orgId)) <= 1
    ) {
      return { success: false, error: LAST_OWNER };
    }

    const updated = await setMemberRole(orgId, userId, next);
    if (!updated) {
      return { success: false, error: "That person is no longer in this organization." };
    }
    revalidatePath(MEMBERS_PATH);
    return { success: true };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}
