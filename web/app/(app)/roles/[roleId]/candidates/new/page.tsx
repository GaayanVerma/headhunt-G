import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateUploadForm } from "@/components/candidates/CandidateUploadForm";
import { getCurrentOrgId } from "@/lib/auth/session";
import { findRoleById } from "@/lib/repositories/role";

export const dynamic = "force-dynamic";

export default async function AddCandidatePage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const orgId = await getCurrentOrgId();
  const role = await findRoleById(orgId, roleId);
  if (!role) notFound();

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/roles">Roles</Link>
        <span>/</span>
        <Link href={`/roles/${roleId}`}>{role.title}</Link>
        <span>/</span>
        <span aria-current="page">Add candidate</span>
      </nav>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">{role.title}</span>
          <h1 className="page-title">Add a candidate</h1>
          <p className="page-lede">
            Upload a LinkedIn PDF or paste profile text. Claude normalises the profile and
            scores it against this role.
          </p>
        </div>
      </div>
      <CandidateUploadForm roleId={roleId} />
    </>
  );
}
