import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateEditForm } from "@/components/admin/CandidateEditForm";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { findCandidateById } from "@/lib/repositories/candidate";
import {
  findEvaluationsByCandidateId,
  findReadinessByEvaluationId,
} from "@/lib/repositories/evaluation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ candidateId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminCandidateEditPage({ params, searchParams }: Props) {
  const { candidateId } = await params;
  const sp = await searchParams;

  const viewer = await requirePermission(Permission.CandidateUpdate);
  const [detail, evaluations] = await Promise.all([
    findCandidateById(viewer.orgId, candidateId),
    findEvaluationsByCandidateId(viewer.orgId, candidateId),
  ]);
  if (!detail) notFound();

  const requested = typeof sp.evaluationId === "string" ? sp.evaluationId : undefined;
  const evaluation = evaluations.find((e) => e.id === requested) ?? evaluations[0] ?? null;
  const readiness = evaluation
    ? await findReadinessByEvaluationId(viewer.orgId, evaluation.id)
    : [];

  return (
    <div className="admin-page admin-page--wide">
      <Link href="/roles" className="profile-back">
        ← Back to roles
      </Link>
      <header className="admin-head">
        <span className="kicker">Edit candidate</span>
        <h1 className="admin-title">{detail.candidate.name ?? "Candidate"}</h1>
      </header>
      <CandidateEditForm
        detail={detail}
        evaluations={evaluations}
        evaluation={evaluation}
        readiness={readiness}
      />
    </div>
  );
}
