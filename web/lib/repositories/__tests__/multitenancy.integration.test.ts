import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { EvaluationResult } from "@/lib/domain/evaluation";

// Hits the live dev DB only when configured; skips cleanly in CI without it.
const skipIntegration = !process.env.AURORA_CLUSTER_ARN;
const TAG = `itest-${Date.now()}`;
const ORG_A = `${TAG}-a`;
const ORG_B = `${TAG}-b`;

function result(score: number): EvaluationResult {
  return {
    overallScore: score,
    recommendation: score >= 50 ? "weak_match" : "not_a_match",
    dimensionScores: {
      skills: score,
      experience: score,
      seniority: score,
      domain: score,
      education: score,
    },
    strengths: [],
    gaps: [],
    rationale: "multi-tenancy integration test",
  };
}

describe.skipIf(skipIntegration)("multi-tenancy isolation (integration)", () => {
  let roleRepo: typeof import("@/lib/repositories/role");
  let candidateRepo: typeof import("@/lib/repositories/candidate");
  let evalRepo: typeof import("@/lib/repositories/evaluation");
  let dbModule: typeof import("@/lib/db/client");
  let schema: typeof import("@/lib/db/schema");
  let drizzle: typeof import("drizzle-orm");

  beforeAll(async () => {
    roleRepo = await import("@/lib/repositories/role");
    candidateRepo = await import("@/lib/repositories/candidate");
    evalRepo = await import("@/lib/repositories/evaluation");
    dbModule = await import("@/lib/db/client");
    schema = await import("@/lib/db/schema");
    drizzle = await import("drizzle-orm");

    // Two Better Auth organizations (text ids).
    await dbModule.db.insert(schema.organization).values([
      { id: ORG_A, name: `${TAG} Org A`, slug: `${ORG_A}`, createdAt: new Date() },
      { id: ORG_B, name: `${TAG} Org B`, slug: `${ORG_B}`, createdAt: new Date() },
    ]);
  });

  afterAll(async () => {
    // Cascade removes the orgs' roles/candidates/evaluations.
    await dbModule.db
      .delete(schema.organization)
      .where(drizzle.inArray(schema.organization.id, [ORG_A, ORG_B]));
  });

  it("creates an org-scoped role the other org cannot see", async () => {
    const role = await roleRepo.createRole(ORG_A, {
      title: `${TAG} Role`,
      rawJd: "Job description.",
    });

    expect(await roleRepo.findRoleById(ORG_A, role.id)).not.toBeNull();
    expect(await roleRepo.findRoleById(ORG_B, role.id)).toBeNull(); // isolation

    const aRoles = await roleRepo.findAllRoles(ORG_A, { limit: 100 });
    const bRoles = await roleRepo.findAllRoles(ORG_B, { limit: 100 });
    expect(aRoles.some((r) => r.id === role.id)).toBe(true);
    expect(bRoles.some((r) => r.id === role.id)).toBe(false);
  });

  it("scopes candidates and evaluations (incl. upsert + ranking) to their org", async () => {
    const role = await roleRepo.createRole(ORG_A, {
      title: `${TAG} Eval Role`,
      rawJd: "Job description.",
    });
    const candidate = await candidateRepo.createCandidate(ORG_A, {
      name: `${TAG} Candidate`,
      rawText: "candidate text",
    });
    expect(await candidateRepo.findCandidateById(ORG_B, candidate.id)).toBeNull();

    const first = await evalRepo.upsertEvaluation(ORG_A, {
      roleId: role.id,
      candidateId: candidate.id,
      model: "test/model",
      result: result(40),
    });
    const second = await evalRepo.upsertEvaluation(ORG_A, {
      roleId: role.id,
      candidateId: candidate.id,
      model: "test/model",
      result: result(88),
    });
    expect(second.id).toBe(first.id); // upserted in place
    expect(second.overallScore).toBe(88);

    expect(await evalRepo.findEvaluationById(ORG_B, first.id)).toBeNull();
    expect(await evalRepo.findCandidatesByRoleRanked(ORG_A, role.id)).toHaveLength(1);
    expect(await evalRepo.findCandidatesByRoleRanked(ORG_B, role.id)).toHaveLength(0);
    expect((await evalRepo.countEvaluationsByRole(ORG_A)).get(role.id)).toBe(1);
    expect((await evalRepo.countEvaluationsByRole(ORG_B)).get(role.id)).toBeUndefined();
  }, 30_000);

  it("covers create + find-by-pair + list-by-role evaluation read paths", async () => {
    const role = await roleRepo.createRole(ORG_A, {
      title: `${TAG} Read Role`,
      rawJd: "Job description.",
    });
    const candidate = await candidateRepo.createCandidate(ORG_A, {
      name: `${TAG} Read Candidate`,
      rawText: "candidate text",
    });

    // No evaluation yet for this (role, candidate) pair.
    expect(
      await evalRepo.findEvaluationByRoleAndCandidate(ORG_A, role.id, candidate.id),
    ).toBeNull();

    const created = await evalRepo.createEvaluation(ORG_A, {
      roleId: role.id,
      candidateId: candidate.id,
      model: "test/model",
      result: result(72),
    });
    expect(created.overallScore).toBe(72);

    const found = await evalRepo.findEvaluationByRoleAndCandidate(
      ORG_A,
      role.id,
      candidate.id,
    );
    expect(found?.id).toBe(created.id);
    expect(
      await evalRepo.findEvaluationByRoleAndCandidate(ORG_B, role.id, candidate.id),
    ).toBeNull(); // isolation

    const list = await evalRepo.findEvaluationsByRoleId(ORG_A, role.id);
    expect(list.map((row) => row.id)).toContain(created.id);
    expect(await evalRepo.findEvaluationsByRoleId(ORG_B, role.id)).toHaveLength(0);
  }, 30_000);
});
