import { DevAdminConsole } from "@/components/admin/DevAdminConsole";
import { requirePlatformAdmin } from "@/lib/auth/viewer";

export const dynamic = "force-dynamic";

export default async function DevAdminPage() {
  const { userId } = await requirePlatformAdmin();
  return <DevAdminConsole viewerId={userId} />;
}
