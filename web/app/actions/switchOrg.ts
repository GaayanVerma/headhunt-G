"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { requirePlatformAdmin } from "@/lib/auth/viewer";
import { db } from "@/lib/db/client";
import { session } from "@/lib/db/schema";

export async function switchOrgAction(orgId: string): Promise<void> {
  await requirePlatformAdmin();
  const current = await getSession();
  if (!current?.session) redirect("/login");

  await db
    .update(session)
    .set({ activeOrganizationId: orgId })
    .where(eq(session.id, current.session.id));

  revalidatePath("/", "layout");

  redirect("/roles");
}
