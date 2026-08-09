import type { Metadata } from "next";
import Link from "next/link";
import { AccessGuard } from "@/components/auth/AccessGuard";
import { NewRoleForm } from "@/components/roles/NewRoleForm";
import { Permission } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Create a role" };

export default function NewRolePage() {
  return (
    <AccessGuard require={Permission.RoleCreate} strict>
      <div className="create-role">
        <Link href="/roles" className="meta create-back">
          ← Back to roles
        </Link>
        <span className="kicker create-kicker">New role</span>
        <h1 className="create-title">Create a Role</h1>
        <p className="create-lede">
          Tell us what you&apos;re hiring for. We&apos;ll evaluate candidates and return a
          shortlist — sourcing and shortlisting happen offline.
        </p>
        <NewRoleForm />
      </div>
    </AccessGuard>
  );
}
