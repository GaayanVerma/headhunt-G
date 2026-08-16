import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  candidates,
  evaluationReadiness,
  evaluations,
  roles,
  type EvaluationReadinessRow,
  type EvaluationRow,
} from "@/lib/db/schema";
import { type DecisionChoice, overallReadinessScore } from "@/lib/domain/profile";
import type { EvaluationResult, Recommendation } from "@/lib/domain/evaluation";
import type { EvaluationReadinessDto } from "@/lib/validation/forms";
import { withRetry } from "./utils";

const DEFAULT_LIMIT = 50;

/** One row of the per-role candidate ranking, joined with its candidate. */
export interface RankedCandidate {
  evaluationId: string;
  candidateId: string;
  name: string | null;
  headline: string | null;
  summary: string | null;
  photoUrl: string | null;
  overallScore: number;
  recommendation: Recommendation;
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

export interface CandidateEvaluationSummary {
  id: string;
  roleId: string;
  roleTitle: string;
  overallScore: number;
  recommendation: Recommendation;
}

// Every function is scoped to `orgId`.

/** Candidates for a role, ranked by descending readiness score. */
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
        summary: candidates.summary,
        photoUrl: candidates.photoUrl,
        overallScore: evaluations.overallScore,
        recommendation: evaluations.recommendation,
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

/** The startup-readiness dimensions for an evaluation, org-scoped via the parent. */
export async function findReadinessByEvaluationId(
  orgId: string,
  evaluationId: string,
): Promise<EvaluationReadinessRow[]> {
  return withRetry(() =>
    db
      .select({
        id: evaluationReadiness.id,
        evaluationId: evaluationReadiness.evaluationId,
        dimension: evaluationReadiness.dimension,
        score: evaluationReadiness.score,
        summary: evaluationReadiness.summary,
        evidence: evaluationReadiness.evidence,
      })
      .from(evaluationReadiness)
      .innerJoin(evaluations, eq(evaluationReadiness.evaluationId, evaluations.id))
      .where(and(eq(evaluations.orgId, orgId), eq(evaluationReadiness.evaluationId, evaluationId))),
  );
}

export async function findEvaluationsByCandidateId(
  orgId: string,
  candidateId: string,
): Promise<CandidateEvaluationSummary[]> {
  return withRetry(() =>
    db
      .select({
        id: evaluations.id,
        roleId: evaluations.roleId,
        roleTitle: roles.title,
        overallScore: evaluations.overallScore,
        recommendation: evaluations.recommendation,
      })
      .from(evaluations)
      .innerJoin(roles, eq(evaluations.roleId, roles.id))
      .where(and(eq(evaluations.orgId, orgId), eq(evaluations.candidateId, candidateId)))
      .orderBy(desc(evaluations.overallScore)),
  );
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

/**
 * Insert or replace the evaluation for a (role, candidate) pair and its
 * readiness rows, refreshing `updated_at`. A re-evaluation preserves any
 * founder `decision` (the upsert does not touch it). Relies on the
 * `evaluations_role_candidate_uniq` constraint.
 */
export async function upsertEvaluation(
  orgId: string,
  input: CreateEvaluationInput,
): Promise<EvaluationRow> {
  const { result } = input;
  return withRetry(() =>
    db.transaction(async (tx) => {
      const [row] = await tx
        .insert(evaluations)
        .values({
          orgId,
          roleId: input.roleId,
          candidateId: input.candidateId,
          overallScore: result.overallScore,
          recommendation: result.recommendation,
          model: input.model,
        })
        .onConflictDoUpdate({
          target: [evaluations.roleId, evaluations.candidateId],
          set: {
            overallScore: result.overallScore,
            recommendation: result.recommendation,
            model: input.model,
            updatedAt: sql`now()`,
          },
        })
        .returning();
      if (!row) throw new Error("upsertEvaluation: upsert returned no row");

      await tx.delete(evaluationReadiness).where(eq(evaluationReadiness.evaluationId, row.id));
      if (result.readiness.length) {
        await tx.insert(evaluationReadiness).values(
          result.readiness.map((d) => ({
            evaluationId: row.id,
            dimension: d.dimension,
            score: d.score,
            summary: d.summary,
            evidence: d.evidence,
          })),
        );
      }
      return row;
    }),
  );
}

export async function setEvaluationReadiness(
  orgId: string,
  evaluationId: string,
  input: EvaluationReadinessDto,
): Promise<EvaluationRow | null> {
  const owner = await findEvaluationById(orgId, evaluationId);
  if (!owner) return null;

  return withRetry(() =>
    db.transaction(async (tx) => {
      await tx.delete(evaluationReadiness).where(eq(evaluationReadiness.evaluationId, evaluationId));
      
      await tx.insert(evaluationReadiness).values(
        input.dimensions.map((d) => ({
          evaluationId,
          dimension: d.dimension,
          score: d.score,
          summary: d.summary,
          evidence: d.evidence,
        })),
      );

      const [row] = await tx
        .update(evaluations)
        .set({
          overallScore: overallReadinessScore(input.dimensions.map((d) => d.score)),
          recommendation: input.recommendation,
          updatedAt: sql`now()`,
        })
        .where(eq(evaluations.id, evaluationId))
        .returning();
      return row ?? null;
    }),
  );
}

/** Persist (or clear) the founder's interview decision. */
export async function setDecision(
  orgId: string,
  evaluationId: string,
  decision: DecisionChoice | null,
): Promise<EvaluationRow | null> {
  const rows = await withRetry(() =>
    db
      .update(evaluations)
      .set({ decision, updatedAt: sql`now()` })
      .where(and(eq(evaluations.orgId, orgId), eq(evaluations.id, evaluationId)))
      .returning(),
  );
  return rows[0] ?? null;
}

/** Count of evaluations per role within an org, keyed by role id. */
export async function countEvaluationsByRole(orgId: string): Promise<Map<string, number>> {
  const rows = await withRetry(() =>
    db
      .select({ roleId: evaluations.roleId, count: sql<number>`count(*)::int` })
      .from(evaluations)
      .where(eq(evaluations.orgId, orgId))
      .groupBy(evaluations.roleId),
  );
  return new Map(rows.map((r) => [r.roleId, Number(r.count)]));
}
