import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { roles, type RoleRow } from "@/lib/db/schema";
import type { RoleRequirements } from "@/lib/domain/role";
import { withRetry } from "./utils";

/**
 * Default page size. Kept well under the Data API's 1 MB response ceiling
 * because `raw_jd` can be a multi-KB blob.
 */
const DEFAULT_LIMIT = 50;

export interface CreateRoleInput {
  rawJd: string;
  requirements: RoleRequirements;
}

export interface ListOptions {
  limit?: number;
  offset?: number;
}

/** Project a role row back into the structured-requirements shape the eval prompt expects. */
export function roleRequirementsFromRow(row: RoleRow): RoleRequirements {
  return {
    title: row.title,
    seniority: row.seniority ?? undefined,
    mustHaveSkills: row.mustHaveSkills,
    niceToHaveSkills: row.niceToHaveSkills,
    minYearsExperience: row.minYearsExperience ?? undefined,
    domains: row.domains,
    responsibilities: row.responsibilities,
    location: row.location ?? undefined,
  };
}

// Every function is scoped to `orgId` — no query can return another org's rows.

export async function findAllRoles(
  orgId: string,
  opts: ListOptions = {},
): Promise<RoleRow[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const offset = opts.offset ?? 0;
  return withRetry(() =>
    db
      .select()
      .from(roles)
      .where(eq(roles.orgId, orgId))
      .orderBy(desc(roles.createdAt))
      .limit(limit)
      .offset(offset),
  );
}

export async function findRoleById(orgId: string, id: string): Promise<RoleRow | null> {
  const rows = await withRetry(() =>
    db
      .select()
      .from(roles)
      .where(and(eq(roles.orgId, orgId), eq(roles.id, id)))
      .limit(1),
  );
  return rows[0] ?? null;
}

export async function createRole(orgId: string, input: CreateRoleInput): Promise<RoleRow> {
  const r = input.requirements;
  const rows = await withRetry(() =>
    db
      .insert(roles)
      .values({
        orgId,
        title: r.title,
        rawJd: input.rawJd,
        seniority: r.seniority,
        minYearsExperience: r.minYearsExperience,
        location: r.location,
        mustHaveSkills: r.mustHaveSkills,
        niceToHaveSkills: r.niceToHaveSkills,
        domains: r.domains,
        responsibilities: r.responsibilities,
      })
      .returning(),
  );
  const created = rows[0];
  if (!created) throw new Error("createRole: insert returned no row");
  return created;
}

/** Patch a role's fields (admin dashboard). */
export async function updateRole(
  orgId: string,
  id: string,
  patch: Partial<
    Pick<
      RoleRow,
      | "title"
      | "rawJd"
      | "seniority"
      | "minYearsExperience"
      | "location"
      | "mustHaveSkills"
      | "niceToHaveSkills"
      | "domains"
      | "responsibilities"
    >
  >,
): Promise<RoleRow | null> {
  const rows = await withRetry(() =>
    db
      .update(roles)
      .set(patch)
      .where(and(eq(roles.orgId, orgId), eq(roles.id, id)))
      .returning(),
  );
  return rows[0] ?? null;
}
