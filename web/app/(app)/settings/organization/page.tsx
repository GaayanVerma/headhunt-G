import { OrganizationSettingsForm } from "@/components/settings/OrganizationSettingsForm";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { findOrganizationById } from "@/lib/repositories/organization";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Organization details. Owner-only — `requirePermission` 403s a member. */
export default async function OrganizationSettingsPage() {
  const viewer = await requirePermission(Permission.OrgUpdate);
  const org = await findOrganizationById(viewer.orgId);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Organization</h1>
          <p className="page-lede">Your startup&apos;s name and details.</p>
        </div>
      </div>
      {org ? (
        <OrganizationSettingsForm
          org={{
            id: org.id,
            name: org.name,
            slug: org.slug,
            memberCount: org.memberCount,
            createdAt: dateFmt.format(new Date(org.createdAt)),
          }}
        />
      ) : (
        <p className="muted">This organization no longer exists.</p>
      )}
    </>
  );
}
