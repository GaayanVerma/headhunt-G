import { eq, sql } from "drizzle-orm";
import type { PlatformRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db/client";
import { platformRoleEnum, user } from "@/lib/db/schema";
import { withRetry } from "./utils";

/** Set (or clear) the signed-in user's avatar URL on the Better Auth `user` row. */
export async function setUserImage(userId: string, image: string | null): Promise<void> {
  await withRetry(() => db.update(user).set({ image }).where(eq(user.id, userId)));
}

export async function setPlatformRole(userId: string, role: PlatformRole | null): Promise<void> {
  const value = role
    ? sql`${role}::${sql.identifier(platformRoleEnum.enumName)}`
    : sql`NULL`;
  await withRetry(() => db.update(user).set({ platformRole: value }).where(eq(user.id, userId)));
}

/** Picks the accept-invitation branch: register vs sign in. Better Auth stores emails lowercase. */
export async function findUserByEmail(
  email: string,
): Promise<{ id: string; name: string; email: string } | undefined> {
  const rows = await withRetry(() =>
    db
      .select({ id: user.id, name: user.name, email: user.email })
      .from(user)
      .where(eq(user.email, email.toLowerCase()))
      .limit(1),
  );
  return rows[0];
}
