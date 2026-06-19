import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateRankTable } from "@/components/candidates/CandidateRankTable";
import { FilterBar } from "@/components/candidates/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";
import { getCurrentOrgId } from "@/lib/auth/session";
import { findCandidatesByRoleRanked } from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";
import { filterRanked, parseFilterParams } from "@/lib/ui/filter";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ roleId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RoleDetailPage({ params, searchParams }: Props) {
  const { roleId } = await params;
  const sp = await searchParams;

  const orgId = await getCurrentOrgId();
  const role = await findRoleById(orgId, roleId);
  if (!role) notFound();

  const ranked = await findCandidatesByRoleRanked(orgId, roleId, { limit: 200 });
  const filter = parseFilterParams(sp);
  const shown = filterRanked(ranked, filter);
  const req = role.requirements;
  const justAdded = sp.added === "1";

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/roles">Roles</Link>
        <span>/</span>
        <span aria-current="page">{role.title}</span>
      </nav>

      <div className="page-head">
        <div>
          <span className="page-eyebrow">Role</span>
          <h1 className="page-title">{role.title}</h1>
          {req ? (
            <div className="req-tags">
              {req.seniority ? <span className="chip">{req.seniority}</span> : null}
              {(req.mustHaveSkills ?? []).slice(0, 6).map((skill) => (
                <span className="chip" key={skill}>
                  {skill}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <Link className="btn btn--primary" href={`/roles/${roleId}/candidates/new`}>
          Add candidate
        </Link>
      </div>

      {ranked.length > 0 ? (
        <>
          <Suspense fallback={null}>
            <FilterBar total={ranked.length} shown={shown.length} />
          </Suspense>
          {shown.length > 0 ? (
            <CandidateRankTable roleId={roleId} rows={shown} />
          ) : (
            <EmptyState
              mark="∅"
              title="No matches at this threshold"
              body="No candidates meet the current filters. Lower the minimum score to see more."
            />
          )}
        </>
      ) : (
        <EmptyState
          title="No candidates yet"
          body="Add a candidate by uploading a LinkedIn PDF or pasting their profile. Claude scores the match against this role."
          actionHref={`/roles/${roleId}/candidates/new`}
          actionLabel="Add candidate"
        />
      )}

      {justAdded ? <Toast message="Candidate evaluated and ranked." /> : null}
    </>
  );
}
