import Link from "next/link";
import { AcceptInvitationButton } from "@/components/auth/AcceptInvitationButton";
import { InvitationRegisterForm } from "@/components/auth/InvitationRegisterForm";
import { getSession } from "@/lib/auth/session";
import { findInvitationDetailById } from "@/lib/repositories/organization";
import { findUserByEmail } from "@/lib/repositories/user";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-invite">
      <span className="page-eyebrow">Invitation</span>
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}

/** Five branches; a server component because the branch needs a DB lookup and the live session. */
export default async function AcceptInvitationPage({ params }: Props) {
  const { id } = await params;
  const invitation = await findInvitationDetailById(id);

  // 1. Nothing usable behind this link. Deliberately never renders a form.
  if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) {
    return (
      <Panel title="This invitation isn't valid">
        <p className="page-lede">
          It may have already been used, been cancelled, or expired. Ask whoever
          invited you to send a new one.
        </p>
        <p className="auth-invite-foot">
          <Link href="/login">Go to sign in</Link>
        </p>
      </Panel>
    );
  }

  const session = await getSession();
  const signedInEmail = session?.user?.email?.toLowerCase();
  const invitedEmail = invitation.email.toLowerCase();

  // 2. Wrong account — accepting would quietly put the wrong user into the org.
  if (signedInEmail && signedInEmail !== invitedEmail) {
    return (
      <Panel title="Wrong account">
        <p className="page-lede">
          This invitation was sent to <strong>{invitation.email}</strong>, but
          you&apos;re signed in as <strong>{session!.user.email}</strong>. Sign out
          and open this link again.
        </p>
        <p className="auth-invite-foot">
          <Link href="/login">Sign in as someone else</Link>
        </p>
      </Panel>
    );
  }

  // 3. Signed in as the invitee — one click to join.
  if (signedInEmail === invitedEmail) {
    return (
      <Panel title={`Join ${invitation.organizationName}`}>
        <p className="page-lede">
          {invitation.inviterName} invited you to collaborate on this team&apos;s
          roles and candidates.
        </p>
        <AcceptInvitationButton invitationId={invitation.id} />
      </Panel>
    );
  }

  const existing = await findUserByEmail(invitation.email);

  // 4. They already have an account but aren't signed in.
  if (existing) {
    const next = encodeURIComponent(`/accept-invitation/${invitation.id}`);
    return (
      <Panel title={`Join ${invitation.organizationName}`}>
        <p className="page-lede">
          You already have a HeadHunt account for <strong>{invitation.email}</strong>.
          Sign in and you&apos;ll come straight back here to accept.
        </p>
        <p className="auth-invite-foot">
          <Link className="btn btn--primary" href={`/login?next=${next}`}>
            Sign in to accept
          </Link>
        </p>
      </Panel>
    );
  }

  // 5. New person. The email is fixed by the invitation and is not an input.
  return (
    <Panel title={`Join ${invitation.organizationName}`}>
      <p className="page-lede">
        {invitation.inviterName} invited you to collaborate on this team&apos;s
        roles and candidates. Set a password to get started.
      </p>
      <InvitationRegisterForm invitationId={invitation.id} email={invitation.email} />
    </Panel>
  );
}
