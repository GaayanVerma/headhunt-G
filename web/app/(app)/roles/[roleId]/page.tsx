import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateShortlist } from "@/components/candidates/CandidateShortlist";
import { EmptyState } from "@/components/ui/EmptyState";
import { Toast } from "@/components/ui/Toast";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { findCandidatesByRoleRanked } from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";

export const dynamic = "force-dynamic";

function summarize(rawJd: string): string {
  const clean = rawJd
    .replace(/[#*_`>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean.length > 200 ? `${clean.slice(0, 200).trimEnd()}…` : clean;
}

type Props = {
  params: Promise<{ roleId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RoleDetailPage({ params, searchParams }: Props) {
  const { roleId } = await params;
  const sp = await searchParams;

  const viewer = await requirePermission(Permission.RoleRead);
  const role = await findRoleById(viewer.orgId, roleId);
  if (!role) notFound();

  const ranked = await findCandidatesByRoleRanked(viewer.orgId, roleId, { limit: 200 });
  const ready = ranked.length > 0;
  const justAdded = sp.added === "1";
  const canUpdateRole = viewer.can(Permission.RoleUpdate);
  const canAddCandidate = viewer.can(Permission.CandidateCreate);

  return (
    <>
      <Link href="/roles" className="meta create-back">
        ← Back to roles
      </Link>

      <div className="shortlist-head">
        <div>
          <span className="kicker">
            {ready
              ? `Shortlist · ${ranked.length} ${ranked.length === 1 ? "candidate" : "candidates"}`
              : "Evaluating"}
          </span>
          <h1 className="shortlist-title">{role.title}</h1>
          <p className="shortlist-lede">{summarize(role.rawJd)}</p>
        </div>
        <div className="shortlist-head-actions">
          {canUpdateRole ? (
            <Link className="btn btn--outline" href={`/admin/roles/${roleId}`}>
              Edit role
            </Link>
          ) : null}
          {canAddCandidate ? (
            <Link className="btn btn--primary" href={`/roles/${roleId}/candidates/new`}>
              + Add candidate
            </Link>
          ) : null}
        </div>
      </div>

      {ready ? (
        <CandidateShortlist roleId={roleId} rows={ranked} />
      ) : canAddCandidate ? (
        <EmptyState
          title="No candidates yet"
          body="Add a candidate — upload a LinkedIn PDF or paste their profile. We'll evaluate the match and rank them into your shortlist."
          actionHref={`/roles/${roleId}/candidates/new`}
          actionLabel="+ Add candidate"
        />
      ) : (
        <EmptyState
          title="No candidates yet"
          body="HeadHunt is still sourcing for this role — check back soon."
        />
      )}

      {justAdded ? <Toast message="Candidate evaluated and added to the shortlist." /> : null}
    </>
  );
}
