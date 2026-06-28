import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { user } from "@/lib/db/schema";
import { withRetry } from "./utils";

/** Set (or clear) the signed-in user's avatar URL on the Better Auth `user` row. */
export async function setUserImage(userId: string, image: string | null): Promise<void> {
  await withRetry(() => db.update(user).set({ image }).where(eq(user.id, userId)));
}
