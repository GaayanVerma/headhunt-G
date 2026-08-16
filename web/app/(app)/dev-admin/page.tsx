import { DevAdminConsole } from "@/components/admin/DevAdminConsole";
import { getActiveOrganization } from "@/lib/auth/session";
import { requirePlatformAdmin } from "@/lib/auth/viewer";
import { findUserOrganizations } from "@/lib/repositories/organization";

export const dynamic = "force-dynamic";

export default async function DevAdminPage() {
  const { userId } = await requirePlatformAdmin();

  const [active, homeOrgs] = await Promise.all([
    getActiveOrganization(),
    findUserOrganizations(userId),
  ]);

  return (
    <DevAdminConsole
      viewerId={userId}
      activeOrg={active ? { id: active.id, name: active.name } : null}
      homeOrgs={homeOrgs}
    />
  );
}
