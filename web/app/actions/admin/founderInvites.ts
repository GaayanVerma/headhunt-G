"use server";

import { requirePlatformAdmin } from "@/lib/auth/viewer";
import { sendEmail } from "@/lib/email/send";
import { founderInvitationEmail } from "@/lib/email/templates";
import { founderRegisterUrl } from "@/lib/email/urls";
import {
  createFounderInvitation,
  findFounderInvitationById,
  FOUNDER_INVITE_TTL_MS,
  FounderInviteStatus,
  listRecentFounderInvitations,
  refreshFounderInvitationExpiry,
  revokeFounderInvitation,
} from "@/lib/repositories/founderInvitation";
import { findUserByEmail } from "@/lib/repositories/user";
import { founderInviteSchema } from "@/lib/validation/forms";

/** Every action gates itself: a Server Action is a directly addressable POST and does not inherit the page's auth. */

export type FounderInviteResult = { success: true } | { success: false; error: string };

export type CreateFounderInviteResult =
  | { success: true; email: string; registerUrl: string; delivered: boolean }
  | { success: false; error: string };

const WRITE_FAILED = "Couldn't save that. Please try again.";
const READ_FAILED = "Couldn't load that. Please try again.";
const NOT_PENDING = "That invitation is no longer pending.";
const ACCOUNT_EXISTS =
  "An account already exists for that email. Invite them to an organization instead.";

export interface FounderInviteSummary {
  id: string;
  email: string;
  name: string | null;
  suggestedOrgName: string | null;
  status: string;
  /** True once the grant has been spent on an organization. */
  organizationName: string | null;
  expiresAt: string;
  createdAt: string;
  isExpired: boolean;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Issue an invitation and email the register link. */
export async function createFounderInviteAction(
  formData: FormData,
): Promise<CreateFounderInviteResult> {
  const { userId } = await requirePlatformAdmin();

  const parsed = founderInviteSchema.safeParse({
    email: formData.get("email"),
    name: formData.get("name") || null,
    suggestedOrgName: formData.get("suggestedOrgName") || null,
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const { email, name, suggestedOrgName } = parsed.data;

  // A founder invite only works for a brand-new account; registering would collide.
  if (await findUserByEmail(email)) return { success: false, error: ACCOUNT_EXISTS };

  let id: string;
  let expiresAt: Date;
  try {
    const created = await createFounderInvitation({
      email,
      name: name ?? null,
      suggestedOrgName: suggestedOrgName ?? null,
      invitedByUserId: userId,
    });
    id = created.id;
    expiresAt = created.expiresAt;
  } catch {
    return { success: false, error: WRITE_FAILED };
  }

  const registerUrl = founderRegisterUrl(id);
  const mail = founderInvitationEmail({
    registerUrl,
    inviteeName: name ?? null,
    suggestedOrgName: suggestedOrgName ?? null,
    expiresAt,
  });
  // The row is already committed — a dead mail provider must not undo it.
  const { delivered } = await sendEmail({ to: email, ...mail });

  return { success: true, email, registerUrl, delivered };
}

/** Cancel an invitation that hasn't been used yet. */
export async function revokeFounderInviteAction(id: string): Promise<FounderInviteResult> {
  await requirePlatformAdmin();
  try {
    // An accepted invite stays accepted; an account already exists behind it.
    const revoked = await revokeFounderInvitation(id);
    return revoked ? { success: true } : { success: false, error: NOT_PENDING };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }
}

/** Re-send the register link and push the expiry out. */
export async function resendFounderInviteAction(id: string): Promise<FounderInviteResult> {
  await requirePlatformAdmin();

  const invitation = await findFounderInvitationById(id);
  if (!invitation) return { success: false, error: "That invitation no longer exists." };
  if (invitation.status !== FounderInviteStatus.Pending) {
    return { success: false, error: NOT_PENDING };
  }
  // They may have registered through a different invitation since this one was sent.
  if (await findUserByEmail(invitation.email)) {
    return { success: false, error: ACCOUNT_EXISTS };
  }

  const expiresAt = new Date(Date.now() + FOUNDER_INVITE_TTL_MS);
  try {
    const refreshed = await refreshFounderInvitationExpiry(id, expiresAt);
    if (!refreshed) return { success: false, error: NOT_PENDING };
  } catch {
    return { success: false, error: WRITE_FAILED };
  }

  const mail = founderInvitationEmail({
    registerUrl: founderRegisterUrl(id),
    inviteeName: invitation.name,
    suggestedOrgName: invitation.suggestedOrgName,
    expiresAt,
  });
  const { delivered } = await sendEmail({ to: invitation.email, ...mail });
  if (!delivered) {
    return { success: false, error: "Couldn't send the email. The register link still works." };
  }
  return { success: true };
}

/** Recent invitations, for the console's list. */
export async function listFounderInvitesAction(): Promise<
  { success: true; data: FounderInviteSummary[] } | { success: false; error: string }
> {
  await requirePlatformAdmin();
  try {
    const rows = await listRecentFounderInvitations();
    const now = Date.now();
    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        email: row.email,
        name: row.name,
        suggestedOrgName: row.suggestedOrgName,
        status: row.status,
        organizationName: row.organizationName,
        expiresAt: dateFmt.format(new Date(row.expiresAt)),
        createdAt: dateFmt.format(new Date(row.createdAt)),
        isExpired:
          row.status === FounderInviteStatus.Pending &&
          new Date(row.expiresAt).getTime() < now,
      })),
    };
  } catch {
    return { success: false, error: READ_FAILED };
  }
}
