/** Invite-only signup. `disableSignUp` is unusable here: it rejects before hooks run, blocking invited users too. */

export type SignupGrant =
  | { allowed: true; reason: "public" | "member-invitation" | "founder-invitation" }
  | { allowed: false };

export interface SignupPolicyInput {
  /** `PUBLIC_SIGNUP_ENABLED` — the dev escape hatch. */
  publicSignupEnabled: boolean;
  /** A pending, unexpired `invitation` row exists for this email. */
  memberInvitePending: boolean;
  /** A pending, unexpired `founder_invitation` row exists for this email. */
  founderInvitePending: boolean;
}

/** Keyed on email, not a body token: an invite to x@corp.com only reaches that mailbox, so it is the grant. */
export function decideSignup(input: SignupPolicyInput): SignupGrant {
  if (input.publicSignupEnabled) return { allowed: true, reason: "public" };
  if (input.memberInvitePending) return { allowed: true, reason: "member-invitation" };
  if (input.founderInvitePending) return { allowed: true, reason: "founder-invitation" };
  return { allowed: false };
}

/** Denial message — says how to get in without leaking whether the address is known. */
export const SIGNUP_DENIED_MESSAGE =
  "Registration is by invitation only. Ask your organization's owner to invite you.";
