import type { Metadata } from "next";
import Link from "next/link";
import { NewRoleForm } from "@/components/roles/NewRoleForm";

export const metadata: Metadata = { title: "New role" };

export default function NewRolePage() {
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/roles">Roles</Link>
        <span>/</span>
        <span aria-current="page">New</span>
      </nav>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Define a role</span>
          <h1 className="page-title">New role</h1>
          <p className="page-lede">
            Paste a job description. Claude extracts the structured requirements used to
            score every candidate.
          </p>
        </div>
      </div>
      <NewRoleForm />
    </>
  );
}
