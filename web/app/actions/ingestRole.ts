"use server";

import { RoleStructuringError } from "@/lib/ai/errors";
import { structureRole } from "@/lib/ai/structureRole";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { createRole } from "@/lib/repositories/role";
import type { IngestRoleResult } from "./types";

/**
 * Ingest a role from a pasted job description (RBAC: `role:create`):
 * structure it into `RoleRequirements` via Claude → persist, deriving the
 * title from the structured requirements.
 */
export async function ingestRole(input: {
  rawJd: string;
}): Promise<IngestRoleResult> {
  const auth = await authorize(Permission.RoleCreate);
  if (!auth.ok) return { success: false, error: auth.error };

  try {
    const rawJd = input.rawJd?.trim() ?? "";
    if (!rawJd) {
      return { success: false, error: "Paste a job description to continue." };
    }

    const requirements = await structureRole(rawJd);
    const role = await createRole(auth.viewer.orgId, { rawJd, requirements });

    return { success: true, roleId: role.id };
  } catch (err) {
    const error =
      err instanceof RoleStructuringError
        ? "We couldn't structure that job description. Check it and try again."
        : "Something went wrong while creating the role. Please try again.";
    return { success: false, error };
  }
}
