import Link from "next/link";
import { RolesList, type RoleListItem } from "@/components/roles/RolesList";
import { EmptyState } from "@/components/ui/EmptyState";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { countEvaluationsByRole } from "@/lib/repositories/evaluation";
import { findAllRoles } from "@/lib/repositories/role";

// Always reflect the live database.
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** One-line role summary from the raw JD (location/description columns land in
 *  the data phase; for now we derive a clean blurb from the pasted text). */
function summarize(rawJd: string): string {
  const clean = rawJd
    .replace(/[#*_`>]+/g, " ") // strip markdown markers
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > 150 ? `${clean.slice(0, 150).trimEnd()}…` : clean;
}

export default async function RolesPage() {
  const viewer = await requirePermission(Permission.RoleRead);
  const canCreate = viewer.can(Permission.RoleCreate);
  const [roles, counts] = await Promise.all([
    findAllRoles(viewer.orgId, { limit: 100 }),
    countEvaluationsByRole(viewer.orgId),
  ]);

  const items: RoleListItem[] = roles.map((role) => {
    const count = counts.get(role.id) ?? 0;
    const ready = count > 0;
    return {
      id: role.id,
      title: role.title,
      ready,
      description: summarize(role.rawJd),
      seniority: role.seniority ?? null,
      createdAt: dateFmt.format(new Date(role.createdAt)),
      count,
      countLabel: ready ? "Shortlisted" : "Evaluating",
    };
  });

  return (
    <>
      <div className="roles-head">
        <div>
          <span className="kicker">Welcome back, Founder</span>
          <h1 className="roles-title">Your Roles</h1>
          <p className="roles-lede">
            Open a role to explore its shortlist of vetted candidates, each with a full
            intelligence profile.
          </p>
        </div>
        {canCreate ? (
          <Link className="btn btn--primary" href="/roles/new">
            + Create Role
          </Link>
        ) : null}
      </div>

      {items.length > 0 ? (
        <RolesList roles={items} />
      ) : canCreate ? (
        <EmptyState
          title="No roles yet"
          body="Create your first role — paste a job description and we'll evaluate candidates into a ranked shortlist."
          actionHref="/roles/new"
          actionLabel="+ Create Role"
        />
      ) : (
        <EmptyState
          title="No roles yet"
          body="HeadHunt hasn't created a role for your team yet. Check back soon."
        />
      )}
    </>
  );
}
