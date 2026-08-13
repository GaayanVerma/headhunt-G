import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateJsonImportForm } from "@/components/candidates/CandidateJsonImportForm";
import { CandidateUploadForm } from "@/components/candidates/CandidateUploadForm";
import { Permission } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/viewer";
import { findRoleById } from "@/lib/repositories/role";

export const dynamic = "force-dynamic";

export default async function AddCandidatePage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const viewer = await requirePermission(Permission.CandidateCreate);
  const role = await findRoleById(viewer.orgId, roleId);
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

      <div className="page-head" style={{ marginTop: "2rem" }}>
        <div>
          <h2 className="page-title" style={{ fontSize: "1.1rem" }}>
            Import from extract (temporary)
          </h2>
          <p className="page-lede">
            Pre-scored JSON from extract&apos;s export_to_headhunt.py — uses its scores as-is, no AI
            re-normalization.
          </p>
        </div>
      </div>
      <CandidateJsonImportForm roleId={roleId} />
    </>
  );
}
