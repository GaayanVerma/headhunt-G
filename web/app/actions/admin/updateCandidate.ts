"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { setCandidateCollections, updateCandidate } from "@/lib/repositories/candidate";
import { candidateCollectionsSchema, updateCandidateSchema } from "@/lib/validation/forms";
import type { AdminActionResult } from "./updateRole";

const inputSchema = z.object({
  scalars: updateCandidateSchema,
  collections: candidateCollectionsSchema,
});

/**
 * Admin edit of a candidate: scalar fields + a full replace of the child
 * collections. Org-scoped — both repo calls only touch a candidate in the
 * caller's active org. The profile page is force-dynamic, so it picks up the
 * change without explicit revalidation.
 */
export async function updateCandidateAction(
  candidateId: string,
  input: unknown,
): Promise<AdminActionResult> {
  const auth = await authorize(Permission.CandidateUpdate);
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  try {
    const orgId = auth.viewer.orgId;
    const row = await updateCandidate(orgId, candidateId, parsed.data.scalars);
    if (!row) return { success: false, error: "Candidate not found." };

    const ok = await setCandidateCollections(orgId, candidateId, parsed.data.collections);
    if (!ok) return { success: false, error: "Candidate not found." };

    revalidatePath(`/admin/candidates/${candidateId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Couldn't save changes. Please try again." };
  }
}
