import { notFound } from "next/navigation";
import { CandidateProfile } from "@/components/profile/CandidateProfile";
import { getCurrentOrgId } from "@/lib/auth/session";
import { buildProfileView } from "@/lib/profile/buildProfileView";
import { findCandidateById } from "@/lib/repositories/candidate";
import {
  findEvaluationById,
  findReadinessByEvaluationId,
} from "@/lib/repositories/evaluation";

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

  const [detail, readiness] = await Promise.all([
    findCandidateById(orgId, evaluation.candidateId),
    findReadinessByEvaluationId(orgId, evaluationId),
  ]);
  if (!detail) notFound();

  const view = buildProfileView(detail, evaluation, readiness);

  return (
    <CandidateProfile
      view={view}
      backHref={`/roles/${roleId}`}
      editHref={`/admin/candidates/${evaluation.candidateId}`}
      evaluationId={evaluationId}
    />
  );
}
