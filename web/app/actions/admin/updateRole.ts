"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOrgId } from "@/lib/auth/session";
import { updateRole } from "@/lib/repositories/role";
import { updateRoleSchema } from "@/lib/validation/forms";

export type AdminActionResult = { success: true } | { success: false; error: string };

/**
 * Admin edit of a role. Org-scoped: `updateRole` only mutates a row in the
 * caller's active org, so a member can never edit another tenant's role.
 * (Owner/admin role-gating can be layered on later.)
 */
export async function updateRoleAction(roleId: string, input: unknown): Promise<AdminActionResult> {
  const parsed = updateRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  try {
    const orgId = await getCurrentOrgId();
    const row = await updateRole(orgId, roleId, parsed.data);
    if (!row) return { success: false, error: "Role not found." };
    revalidatePath(`/roles/${roleId}`);
    revalidatePath("/roles");
    revalidatePath(`/admin/roles/${roleId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Couldn't save changes. Please try again." };
  }
}
