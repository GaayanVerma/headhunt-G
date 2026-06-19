import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { candidates, evaluations, type EvaluationRow } from "@/lib/db/schema";
import type {
  DimensionScores,
  EvaluationResult,
  Recommendation,
} from "@/lib/domain/evaluation";
import { withRetry } from "./utils";

const DEFAULT_LIMIT = 50;

/** One row of the per-role candidate ranking, joined with its evaluation. */
export interface RankedCandidate {
  evaluationId: string;
  candidateId: string;
  name: string | null;
  headline: string | null;
  overallScore: number;
  recommendation: Recommendation;
  dimensionScores: DimensionScores;
  strengths: string[];
  gaps: string[];
  rationale: string;
}

export interface CreateEvaluationInput {
  roleId: string;
  candidateId: string;
  result: EvaluationResult;
  model: string;
}

export interface ListOptions {
  limit?: number;
  offset?: number;
}

// Every function is scoped to `orgId`.

/**
 * Candidates for a role, ranked by descending match score. The
 * `evaluations_role_score_idx` index covers the predicate + ordering.
 */
export async function findCandidatesByRoleRanked(
  orgId: string,
  roleId: string,
  opts: ListOptions = {},
): Promise<RankedCandidate[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const offset = opts.offset ?? 0;
  return withRetry(() =>
    db
      .select({
        evaluationId: evaluations.id,
        candidateId: evaluations.candidateId,
        name: candidates.name,
        headline: candidates.headline,
        overallScore: evaluations.overallScore,
        recommendation: evaluations.recommendation,
        dimensionScores: evaluations.dimensionScores,
        strengths: evaluations.strengths,
        gaps: evaluations.gaps,
        rationale: evaluations.rationale,
      })
      .from(evaluations)
      .innerJoin(candidates, eq(evaluations.candidateId, candidates.id))
      .where(and(eq(evaluations.orgId, orgId), eq(evaluations.roleId, roleId)))
      .orderBy(desc(evaluations.overallScore))
      .limit(limit)
      .offset(offset),
  );
}

export async function findEvaluationById(
  orgId: string,
  id: string,
): Promise<EvaluationRow | null> {
  const rows = await withRetry(() =>
    db
      .select()
      .from(evaluations)
      .where(and(eq(evaluations.orgId, orgId), eq(evaluations.id, id)))
      .limit(1),
  );
  return rows[0] ?? null;
}

export async function findEvaluationByRoleAndCandidate(
  orgId: string,
  roleId: string,
  candidateId: string,
): Promise<EvaluationRow | null> {
  const rows = await withRetry(() =>
    db
      .select()
      .from(evaluations)
      .where(
        and(
          eq(evaluations.orgId, orgId),
          eq(evaluations.roleId, roleId),
          eq(evaluations.candidateId, candidateId),
        ),
      )
      .limit(1),
  );
  return rows[0] ?? null;
}

export async function findEvaluationsByRoleId(
  orgId: string,
  roleId: string,
  opts: ListOptions = {},
): Promise<EvaluationRow[]> {
  const limit = opts.limit ?? DEFAULT_LIMIT;
  const offset = opts.offset ?? 0;
  return withRetry(() =>
    db
      .select()
      .from(evaluations)
      .where(and(eq(evaluations.orgId, orgId), eq(evaluations.roleId, roleId)))
      .orderBy(desc(evaluations.overallScore))
      .limit(limit)
      .offset(offset),
  );
}

export async function createEvaluation(
  orgId: string,
  input: CreateEvaluationInput,
): Promise<EvaluationRow> {
  const { result } = input;
  const rows = await withRetry(() =>
    db
      .insert(evaluations)
      .values({
        orgId,
        roleId: input.roleId,
        candidateId: input.candidateId,
        overallScore: result.overallScore,
        recommendation: result.recommendation,
        dimensionScores: result.dimensionScores,
        strengths: result.strengths,
        gaps: result.gaps,
        rationale: result.rationale,
        model: input.model,
      })
      .returning(),
  );
  const created = rows[0];
  if (!created) {
    throw new Error("createEvaluation: insert returned no row");
  }
  return created;
}

/**
 * Insert or replace the evaluation for a (role, candidate) pair, refreshing
 * `updated_at`. Relies on the `evaluations_role_candidate_uniq` constraint.
 */
export async function upsertEvaluation(
  orgId: string,
  input: CreateEvaluationInput,
): Promise<EvaluationRow> {
  const { result } = input;
  const values = {
    orgId,
    roleId: input.roleId,
    candidateId: input.candidateId,
    overallScore: result.overallScore,
    recommendation: result.recommendation,
    dimensionScores: result.dimensionScores,
    strengths: result.strengths,
    gaps: result.gaps,
    rationale: result.rationale,
    model: input.model,
  };
  const rows = await withRetry(() =>
    db
      .insert(evaluations)
      .values(values)
      .onConflictDoUpdate({
        target: [evaluations.roleId, evaluations.candidateId],
        set: { ...values, updatedAt: sql`now()` },
      })
      .returning(),
  );
  const row = rows[0];
  if (!row) {
    throw new Error("upsertEvaluation: upsert returned no row");
  }
  return row;
}

/** Count of evaluations per role within an org, keyed by role id. */
export async function countEvaluationsByRole(
  orgId: string,
): Promise<Map<string, number>> {
  const rows = await withRetry(() =>
    db
      .select({
        roleId: evaluations.roleId,
        count: sql<number>`count(*)::int`,
      })
      .from(evaluations)
      .where(eq(evaluations.orgId, orgId))
      .groupBy(evaluations.roleId),
  );
  return new Map(rows.map((r) => [r.roleId, Number(r.count)]));
}
