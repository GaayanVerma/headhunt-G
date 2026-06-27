"use server";

import { getCurrentOrgId } from "@/lib/auth/session";
import type { DecisionChoice } from "@/lib/domain/profile";
import { setDecision as persistDecision } from "@/lib/repositories/evaluation";

/** Persist (or clear) the founder's interview decision for an evaluation. */
export async function setDecision(
  evaluationId: string,
  decision: DecisionChoice | null,
): Promise<{ success: boolean }> {
  try {
    const orgId = await getCurrentOrgId();
    const row = await persistDecision(orgId, evaluationId, decision);
    return { success: Boolean(row) };
  } catch {
    return { success: false };
  }
}
