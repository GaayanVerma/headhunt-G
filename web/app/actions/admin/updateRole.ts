"use server";

import { revalidatePath } from "next/cache";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { updateRole } from "@/lib/repositories/role";
import { updateRoleSchema } from "@/lib/validation/forms";

export type AdminActionResult = { success: true } | { success: false; error: string };

/**
 * Admin edit of a role (RBAC: `role:update`). Org-scoped: `updateRole` only
 * mutates a row in the caller's active org, so a member can never edit
 * another tenant's role.
 */
export async function updateRoleAction(roleId: string, input: unknown): Promise<AdminActionResult> {
  const auth = await authorize(Permission.RoleUpdate);
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = updateRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  try {
    const row = await updateRole(auth.viewer.orgId, roleId, parsed.data);
    if (!row) return { success: false, error: "Role not found." };
    revalidatePath(`/roles/${roleId}`);
    revalidatePath("/roles");
    revalidatePath(`/admin/roles/${roleId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Couldn't save changes. Please try again." };
  }
}
