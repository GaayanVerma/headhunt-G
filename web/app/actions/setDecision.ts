"use server";

import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import type { DecisionChoice } from "@/lib/domain/profile";
import { setDecision as persistDecision } from "@/lib/repositories/evaluation";

/** Persist (or clear) the founder's interview decision for an evaluation
 *  (RBAC: `evaluation:decide`). */
export async function setDecision(
  evaluationId: string,
  decision: DecisionChoice | null,
): Promise<{ success: boolean }> {
  const auth = await authorize(Permission.EvaluationDecide);
  if (!auth.ok) return { success: false };

  try {
    const row = await persistDecision(auth.viewer.orgId, evaluationId, decision);
    return { success: Boolean(row) };
  } catch {
    return { success: false };
  }
}
