import { AccessGuard } from "@/components/auth/AccessGuard";
import { InviteMemberForm } from "@/components/settings/InviteMemberForm";
import { Permission } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default function MembersPage() {
  return (
    <AccessGuard require={Permission.MemberInvite} strict>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Team</h1>
          <p className="page-lede">
            Invite a teammate to your organization. Share the generated link — they
            sign in and accept to join.
          </p>
        </div>
      </div>
      <InviteMemberForm />
    </AccessGuard>
  );
}
