import { redirect } from "next/navigation";
import { AccountSettingsForm } from "@/components/settings/AccountSettingsForm";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Own account only — org rename moved to the owner-gated /settings/organization. */
export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Profile</h1>
          <p className="page-lede">Your account details.</p>
        </div>
      </div>
      <AccountSettingsForm
        user={{ name: user.name, email: user.email, image: user.image ?? null }}
      />
    </>
  );
}
