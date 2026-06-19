"use server";

import { RoleStructuringError } from "@/lib/ai/errors";
import { structureRole } from "@/lib/ai/structureRole";
import { getCurrentOrgId } from "@/lib/auth/session";
import { createRole } from "@/lib/repositories/role";
import type { IngestRoleResult } from "./types";

/**
 * Ingest a role from a pasted job description: structure it into
 * `RoleRequirements` via Claude → persist, deriving the title from the
 * structured requirements.
 */
export async function ingestRole(input: {
  rawJd: string;
}): Promise<IngestRoleResult> {
  try {
    const rawJd = input.rawJd?.trim() ?? "";
    if (!rawJd) {
      return { success: false, error: "Paste a job description to continue." };
    }

    const orgId = await getCurrentOrgId();
    const requirements = await structureRole(rawJd);
    const role = await createRole(orgId, {
      title: requirements.title,
      rawJd,
      requirements,
    });

    return { success: true, roleId: role.id };
  } catch (err) {
    const error =
      err instanceof RoleStructuringError
        ? "We couldn't structure that job description. Check it and try again."
        : "Something went wrong while creating the role. Please try again.";
    return { success: false, error };
  }
}
