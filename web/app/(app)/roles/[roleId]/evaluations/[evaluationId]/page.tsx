import Link from "next/link";
import { notFound } from "next/navigation";
import { EvaluationDetail } from "@/components/evaluation/EvaluationDetail";
import { getCurrentOrgId } from "@/lib/auth/session";
import { findCandidateById } from "@/lib/repositories/candidate";
import { findEvaluationById } from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";

export const dynamic = "force-dynamic";

export default async function EvaluationDetailPage({
  params,
}: {
  params: Promise<{ roleId: string; evaluationId: string }>;
}) {
  const { roleId, evaluationId } = await params;

  const orgId = await getCurrentOrgId();
  const evaluation = await findEvaluationById(orgId, evaluationId);
  if (!evaluation || evaluation.roleId !== roleId) notFound();

  const [role, candidate] = await Promise.all([
    findRoleById(orgId, roleId),
    findCandidateById(orgId, evaluation.candidateId),
  ]);

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/roles">Roles</Link>
        <span>/</span>
        <Link href={`/roles/${roleId}`}>{role?.title ?? "Role"}</Link>
        <span>/</span>
        <span aria-current="page">{candidate?.name ?? "Candidate"}</span>
      </nav>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Evaluation</span>
          <h1 className="page-title">{candidate?.name ?? "Candidate"}</h1>
          {candidate?.headline ? <p className="page-lede">{candidate.headline}</p> : null}
        </div>
      </div>
      <EvaluationDetail evaluation={evaluation} />
    </>
  );
}
