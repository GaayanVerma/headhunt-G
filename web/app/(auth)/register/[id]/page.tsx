import Link from "next/link";
import { FounderRegisterForm } from "@/components/auth/FounderRegisterForm";
import { getSession } from "@/lib/auth/session";
import {
  findFounderInvitationById,
  FounderInviteStatus,
} from "@/lib/repositories/founderInvitation";
import { findUserByEmail } from "@/lib/repositories/user";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="auth-invite">
      <span className="page-eyebrow">Get started</span>
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}

/** Public by necessity: the visitor is signed out and the unguessable token in the path is the credential. */
export default async function FounderRegisterPage({ params }: Props) {
  const { id } = await params;
  const invitation = await findFounderInvitationById(id);

  if (
    !invitation ||
    invitation.status !== FounderInviteStatus.Pending ||
    invitation.expiresAt < new Date()
  ) {
    return (
      <Panel title="This link isn't valid">
        <p className="page-lede">
          It may have already been used, been cancelled, or expired. Ask whoever
          sent it to issue a new one.
        </p>
        <p className="auth-invite-foot">
          <Link href="/login">Go to sign in</Link>
        </p>
      </Panel>
    );
  }

  const session = await getSession();
  if (session?.user) {
    return (
      <Panel title="You&apos;re already signed in">
        <p className="page-lede">
          Sign out first, then open this link again to set up the new account for{" "}
          <strong>{invitation.email}</strong>.
        </p>
        <p className="auth-invite-foot">
          <Link href="/login">Go to sign in</Link>
        </p>
      </Panel>
    );
  }

  // Address already has an account — registering again would collide.
  if (await findUserByEmail(invitation.email)) {
    return (
      <Panel title="You already have an account">
        <p className="page-lede">
          There&apos;s already a HeadHunt account for <strong>{invitation.email}</strong>.
          Sign in and you&apos;ll be able to finish setting up your organization.
        </p>
        <p className="auth-invite-foot">
          <Link className="btn btn--primary" href="/login">
            Sign in
          </Link>
        </p>
      </Panel>
    );
  }

  return (
    <Panel title="Set up your organization">
      <p className="page-lede">
        {invitation.suggestedOrgName
          ? `You'll be set up as the owner of ${invitation.suggestedOrgName}. `
          : ""}
        Set a password to create your account — you&apos;ll name your organization next.
      </p>
      <FounderRegisterForm
        token={invitation.id}
        email={invitation.email}
        name={invitation.name ?? ""}
      />
    </Panel>
  );
}
