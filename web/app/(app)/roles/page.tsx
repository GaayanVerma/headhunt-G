import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { RolesList, type RoleListItem } from "@/components/roles/RolesList";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentOrgId } from "@/lib/auth/session";
import { countEvaluationsByRole } from "@/lib/repositories/evaluation";
import { findAllRoles } from "@/lib/repositories/role";

// Always reflect the live database.
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export default async function RolesPage() {
  const orgId = await getCurrentOrgId();
  const [roles, counts] = await Promise.all([
    findAllRoles(orgId, { limit: 100 }),
    countEvaluationsByRole(orgId),
  ]);

  const items: RoleListItem[] = roles.map((role) => ({
    id: role.id,
    title: role.title,
    seniority: role.requirements?.seniority ?? null,
    createdAt: dateFmt.format(new Date(role.createdAt)),
    candidateCount: counts.get(role.id) ?? 0,
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Recruiter desk</span>
          <h1 className="page-title">Roles</h1>
          <p className="page-lede">
            Every role you&apos;re screening, with its evaluated candidate count.
          </p>
        </div>
        <Link className="btn btn--primary" href="/roles/new">
          <Icon name="plus" />
          New role
        </Link>
      </div>

      {items.length > 0 ? (
        <RolesList roles={items} />
      ) : (
        <EmptyState
          title="No roles yet"
          body="Paste a job description to create your first role and start screening candidates."
          actionHref="/roles/new"
          actionLabel="Create a role"
        />
      )}
    </>
  );
}
