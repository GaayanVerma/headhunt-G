import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { candidates, type CandidateRow } from "@/lib/db/schema";
import type { CandidateProfile } from "@/lib/domain/candidate";
import { withRetry } from "./utils";

/**
 * Default page size. Kept well under the Data API's 1 MB response ceiling
 * because `raw_text` can be a multi-KB LinkedIn export blob.
 */
const DEFAULT_LIMIT = 50;

export interface CreateCandidateInput {
  name?: string;
  headline?: string;
  rawText: string;
  profile?: CandidateProfile;
}

export interface ListOptions {
  limit?: number;
  offset?: number;
}

// Every function is scoped to `orgId`.

export async function findAllCandidates(
  orgId: string,
  opts: ListOptions = {},
): Promise<CandidateRow[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const offset = opts.offset ?? 0;
  return withRetry(() =>
    db
      .select()
      .from(candidates)
      .where(eq(candidates.orgId, orgId))
      .orderBy(desc(candidates.createdAt))
      .limit(limit)
      .offset(offset),
  );
}

export async function findCandidateById(
  orgId: string,
  id: string,
): Promise<CandidateRow | null> {
  const rows = await withRetry(() =>
    db
      .select()
      .from(candidates)
      .where(and(eq(candidates.orgId, orgId), eq(candidates.id, id)))
      .limit(1),
  );
  return rows[0] ?? null;
}

export async function createCandidate(
  orgId: string,
  input: CreateCandidateInput,
): Promise<CandidateRow> {
  const rows = await withRetry(() =>
    db
      .insert(candidates)
      .values({
        orgId,
        name: input.name,
        headline: input.headline,
        rawText: input.rawText,
        profile: input.profile,
      })
      .returning(),
  );
  const created = rows[0];
  if (!created) {
    throw new Error("createCandidate: insert returned no row");
  }
  return created;
}
