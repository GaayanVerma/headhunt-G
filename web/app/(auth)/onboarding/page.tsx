import Link from "next/link";
import { redirect } from "next/navigation";
import { platformRoleFromUser } from "@/lib/auth/role-resolution";
import { getSession } from "@/lib/auth/session";
import { findUnspentOrgGrant } from "@/lib/repositories/founderInvitation";
import { OnboardingForm } from "./OnboardingForm";

export const dynamic = "force-dynamic";

/** Mirrors `allowUserToCreateOrganization`; the endpoint is the real control, this just hides a form that would 403. */
export default async function OnboardingPage() {
  const session = await getSession();
  if (!session?.session) redirect("/login");

  const isPlatformAdmin = Boolean(platformRoleFromUser(session.user));
  const grant = isPlatformAdmin ? null : await findUnspentOrgGrant(session.user.id);

  if (!isPlatformAdmin && !grant) {
    return (
      <div className="auth-invite">
        <span className="page-eyebrow">Welcome</span>
        <h1 className="page-title">No organization yet</h1>
        <p className="page-lede">
          Your account isn&apos;t set up to create an organization. If you were
          invited to join an existing team, open the invitation link from your
          email. Otherwise, ask your administrator to set one up for you.
        </p>
        <p className="auth-invite-foot">
          <Link href="/login">Back to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth-invite">
      <span className="page-eyebrow">Welcome</span>
      <h1 className="page-title">Name your organization</h1>
      <p className="page-lede">
        Everything you screen — roles, candidates, evaluations — lives under this
        organization. You can invite teammates once it exists.
      </p>
      <OnboardingForm suggestedName={grant?.suggestedOrgName ?? ""} />
    </div>
  );
}
