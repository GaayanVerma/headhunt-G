import { notFound } from "next/navigation";
import { CandidateProfile } from "@/components/profile/CandidateProfile";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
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

  const viewer = await requirePermission(Permission.CandidateRead);
  const evaluation = await findEvaluationById(viewer.orgId, evaluationId);
  if (!evaluation || evaluation.roleId !== roleId) notFound();

  const [detail, readiness] = await Promise.all([
    findCandidateById(viewer.orgId, evaluation.candidateId),
    findReadinessByEvaluationId(viewer.orgId, evaluationId),
  ]);
  if (!detail) notFound();

  const view = buildProfileView(detail, evaluation, readiness);

  return (
    <CandidateProfile
      view={view}
      backHref={`/roles/${roleId}`}
      editHref={
        viewer.can(Permission.CandidateUpdate)
          ? `/admin/candidates/${evaluation.candidateId}?evaluationId=${evaluationId}`
          : undefined
      }
      evaluationId={evaluationId}
    />
  );
}
