import { redirect } from "next/navigation";
import { AccountSettingsForm } from "@/components/settings/AccountSettingsForm";
import { getActiveOrganization, getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** The signed-in user's own account: display name, password, and (owner/admin)
 *  the startup name. Distinct from admin editing of candidate profiles. */
export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const org = await getActiveOrganization();

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Profile</h1>
          <p className="page-lede">Your account details and your startup.</p>
        </div>
      </div>
      <AccountSettingsForm
        user={{ name: user.name, email: user.email, image: user.image ?? null }}
        org={org ? { id: org.id, name: org.name, canEdit: org.canEdit } : null}
      />
    </>
  );
}
