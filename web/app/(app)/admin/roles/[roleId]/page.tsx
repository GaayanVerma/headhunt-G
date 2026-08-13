import Link from "next/link";
import { notFound } from "next/navigation";
import { RoleEditForm } from "@/components/admin/RoleEditForm";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { findRoleById } from "@/lib/repositories/role";

export const dynamic = "force-dynamic";

export default async function AdminRoleEditPage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const viewer = await requirePermission(Permission.RoleUpdate);
  const role = await findRoleById(viewer.orgId, roleId);
  if (!role) notFound();

  return (
    <div className="admin-page">
      <Link href={`/roles/${roleId}`} className="profile-back">
        ← Back to role
      </Link>
      <header className="admin-head">
        <span className="kicker">Edit role</span>
        <h1 className="admin-title">{role.title}</h1>
      </header>
      <RoleEditForm role={role} />
    </div>
  );
}
