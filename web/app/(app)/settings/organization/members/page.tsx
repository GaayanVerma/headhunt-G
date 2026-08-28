import { MembersPanel } from "@/components/settings/MembersPanel";
import { normalizeOrgRole, Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { listOrgMembers, listPendingInvitations } from "@/lib/repositories/organization";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** The team: current members and outstanding invitations. Owner-only. */
export default async function TeamSettingsPage() {
  const viewer = await requirePermission(Permission.MemberRead);

  const [members, invitations] = await Promise.all([
    listOrgMembers(viewer.orgId),
    listPendingInvitations(viewer.orgId),
  ]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Team</h1>
          <p className="page-lede">
            Invite teammates, and manage who has access to this organization.
          </p>
        </div>
      </div>
      <MembersPanel
        viewerId={viewer.userId}
        permissions={viewer.permissions}
        members={members.map((row) => ({
          userId: row.userId,
          name: row.name,
          email: row.email,
          image: row.image,
          role: normalizeOrgRole(row.role),
          isPlatformAdmin: row.isPlatformAdmin,
          joinedAt: dateFmt.format(new Date(row.joinedAt)),
        }))}
        invitations={invitations.map((row) => ({
          id: row.id,
          email: row.email,
          inviterName: row.inviterName,
          expiresAt: dateFmt.format(new Date(row.expiresAt)),
        }))}
      />
    </>
  );
}
