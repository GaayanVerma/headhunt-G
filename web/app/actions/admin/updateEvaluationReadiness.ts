"use server";

import { revalidatePath } from "next/cache";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { setEvaluationReadiness } from "@/lib/repositories/evaluation";
import { evaluationReadinessSchema } from "@/lib/validation/forms";
import type { AdminActionResult } from "./updateRole";

export async function updateEvaluationReadinessAction(
  evaluationId: string,
  input: unknown,
): Promise<AdminActionResult> {
  const auth = await authorize(Permission.CandidateUpdate);
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = evaluationReadinessSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  try {
    const row = await setEvaluationReadiness(auth.viewer.orgId, evaluationId, parsed.data);
    if (!row) return { success: false, error: "Evaluation not found." };

    revalidatePath(`/admin/candidates/${row.candidateId}`);
    revalidatePath(`/roles/${row.roleId}`);
    revalidatePath("/roles");
    return { success: true };
  } catch {
    return { success: false, error: "Couldn't save changes. Please try again." };
  }
}
