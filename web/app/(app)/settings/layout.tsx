import { SettingsNav } from "@/components/settings/SettingsNav";
import { can, Permission } from "@/lib/auth/permissions";
import { getActiveOrganization } from "@/lib/auth/session";
import type { SettingsTab } from "@/lib/ui/settings-tabs";

export const dynamic = "force-dynamic";

/** Organization and Team tabs are owner-only, so a member never sees a tab that would 403. */
export default async function SettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const org = await getActiveOrganization();

  const tabs: SettingsTab[] = [{ href: "/settings/profile", label: "Profile" }];
  if (org && can(org.role, Permission.OrgUpdate)) {
    tabs.push({ href: "/settings/organization", label: "Organization" });
  }
  if (org && can(org.role, Permission.MemberRead)) {
    tabs.push({ href: "/settings/organization/members", label: "Team" });
  }

  return (
    <div className="settings-shell">
      <SettingsNav tabs={tabs} />
      <div className="settings-body">{children}</div>
    </div>
  );
}
