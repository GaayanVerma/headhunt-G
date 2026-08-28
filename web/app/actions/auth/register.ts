"use server";

import { redirect, RedirectType } from "next/navigation";
import { auth } from "@/lib/auth";
import { normalizeOrgRole } from "@/lib/auth/permissions";
import {
  acceptInvitationForUser,
  findInvitationDetailById,
  setActiveOrgForAllUserSessions,
} from "@/lib/repositories/organization";
import {
  findFounderInvitationById,
  FounderInviteStatus,
  markFounderInvitationAccepted,
} from "@/lib/repositories/founderInvitation";
import { findUserByEmail } from "@/lib/repositories/user";
import { registerFromInvitationSchema } from "@/lib/validation/forms";

export type RegisterResult = { success: true } | { success: false; error: string };

const GENERIC_FAILURE = "Couldn't create your account. Please try again.";
const INVITE_UNUSABLE =
  "This invitation is no longer valid. Ask whoever invited you to send a new one.";
const ACCOUNT_EXISTS = "An account already exists for this email. Sign in to continue.";

/** Server-side so the email comes from the invitation row and sign-up cannot drift apart from acceptance. */
export async function registerFromInvitationAction(
  invitationId: string,
  formData: FormData,
): Promise<RegisterResult> {
  const parsed = registerFromInvitationSchema.safeParse({
    name: formData.get("name"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? GENERIC_FAILURE };
  }

  const invitation = await findInvitationDetailById(invitationId);
  if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) {
    return { success: false, error: INVITE_UNUSABLE };
  }
  // A second invitation to an address that already registered must not re-create it.
  if (await findUserByEmail(invitation.email)) {
    return { success: false, error: ACCOUNT_EXISTS };
  }

  let userId: string;
  try {
    // `nextCookies()` writes the session cookie for this server-side call.
    const result = await auth.api.signUpEmail({
      body: {
        email: invitation.email,
        password: parsed.data.password,
        name: parsed.data.name,
      },
    });
    userId = result.user.id;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { success: false, error: message || GENERIC_FAILURE };
  }

  const joined = await acceptInvitationForUser({
    invitationId,
    userId,
    organizationId: invitation.organizationId,
    role: normalizeOrgRole(invitation.role),
  });
  if (!joined) return { success: false, error: INVITE_UNUSABLE };

  // Session predates the membership, so the session.create hook had nothing to default from.
  await setActiveOrgForAllUserSessions(userId, invitation.organizationId);

  // Redirect here, not client-side: returning lets Next refresh this route and flash its consumed branch.
  redirect("/roles", RedirectType.replace);
}


/** Creates no membership — the founder gets the org-creation grant and is sent to /onboarding. */
export async function registerFounderAction(
  token: string,
  formData: FormData,
): Promise<RegisterResult> {
  const parsed = registerFromInvitationSchema.safeParse({
    name: formData.get("name"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? GENERIC_FAILURE };
  }

  const invitation = await findFounderInvitationById(token);
  if (
    !invitation ||
    invitation.status !== FounderInviteStatus.Pending ||
    invitation.expiresAt < new Date()
  ) {
    return { success: false, error: INVITE_UNUSABLE };
  }
  // A second invitation to an address that already registered must not re-create it.
  if (await findUserByEmail(invitation.email)) {
    return { success: false, error: ACCOUNT_EXISTS };
  }

  let userId: string;
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email: invitation.email,
        password: parsed.data.password,
        name: parsed.data.name,
      },
    });
    userId = result.user.id;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { success: false, error: message || GENERIC_FAILURE };
  }

  // Compare-and-set: a replayed register link cannot mint a second org grant.
  const claimed = await markFounderInvitationAccepted(token, userId);
  if (!claimed) return { success: false, error: INVITE_UNUSABLE };

  // Redirect here, not client-side: returning lets Next refresh this route and flash its consumed branch.
  redirect("/onboarding", RedirectType.replace);
}
