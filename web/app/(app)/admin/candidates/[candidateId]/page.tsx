import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateEditForm } from "@/components/admin/CandidateEditForm";
import { getCurrentOrgId } from "@/lib/auth/session";
import { findCandidateById } from "@/lib/repositories/candidate";

export const dynamic = "force-dynamic";

export default async function AdminCandidateEditPage({
  params,
}: {
  params: Promise<{ candidateId: string }>;
}) {
  const { candidateId } = await params;
  const orgId = await getCurrentOrgId();
  const detail = await findCandidateById(orgId, candidateId);
  if (!detail) notFound();

  return (
    <div className="admin-page admin-page--wide">
      <Link href="/roles" className="profile-back">
        ← Back to roles
      </Link>
      <header className="admin-head">
        <span className="kicker">Edit candidate</span>
        <h1 className="admin-title">{detail.candidate.name ?? "Candidate"}</h1>
      </header>
      <CandidateEditForm detail={detail} />
    </div>
  );
}
