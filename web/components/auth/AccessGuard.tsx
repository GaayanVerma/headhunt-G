import type { ReactNode } from "react";
import { forbidden } from "next/navigation";
import type { Permission } from "@/lib/auth/permissions";
import { getViewer } from "@/lib/auth/viewer";

export async function AccessGuard({
  require: permission,
  fallback = null,
  strict = false,
  children,
}: {
  /** The permission that unlocks `children`. */
  require: Permission;
  /** Rendered instead of `children` when the permission is missing. Ignored
   *  when `strict` is set. */
  fallback?: ReactNode;
  /** Denied → render app/forbidden.tsx (a real 403) instead of `fallback`.
   *  Use for page-level shells; leave off for a component-level affordance. */
  strict?: boolean;
  children: ReactNode;
}) {
  const viewer = await getViewer();
  if (viewer.can(permission)) return <>{children}</>;
  if (strict) forbidden();
  return <>{fallback}</>;
}
