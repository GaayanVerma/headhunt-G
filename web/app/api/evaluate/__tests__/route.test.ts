import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  findRoleById: vi.fn(),
  findCandidateById: vi.fn(),
  findEval: vi.fn(),
  upsert: vi.fn(),
  evaluate: vi.fn(),
  authorize: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ env: { ANTHROPIC_MODEL: "test-model" } }));
vi.mock("@/lib/repositories/role", () => ({
  findRoleById: h.findRoleById,
  roleRequirementsFromRow: (r: unknown) => r,
}));
vi.mock("@/lib/repositories/candidate", () => ({
  findCandidateById: h.findCandidateById,
  toCandidateProfile: (d: unknown) => d,
}));
vi.mock("@/lib/repositories/evaluation", () => ({
  findEvaluationByRoleAndCandidate: h.findEval,
  upsertEvaluation: h.upsert,
}));
vi.mock("@/lib/ai/evaluate", () => ({ evaluate: h.evaluate }));
// The route resolves the active org via the RBAC authorize() seam; pin it for unit tests.
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));

import { EvaluationEngineError } from "@/lib/ai/errors";
import { POST } from "../route";

const ROLE_ID = "11111111-1111-4111-8111-111111111111";
const CAND_ID = "22222222-2222-4222-8222-222222222222";

function post(body: unknown): Request {
  return new Request("http://localhost/api/evaluate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const result = {
  overallScore: 80,
  recommendation: "strong_match",
  dimensionScores: { skills: 80, experience: 80, seniority: 80, domain: 80, education: 80 },
  strengths: [],
  gaps: [],
  rationale: "ok",
};
const row = { id: "e1", roleId: ROLE_ID, candidateId: CAND_ID, ...result };

describe("POST /api/evaluate", () => {
  beforeEach(() => {
    Object.values(h).forEach((fn) => fn.mockReset());
    h.authorize.mockResolvedValue({
      ok: true,
      viewer: { orgId: "00000000-0000-4000-8000-0000000000aa" },
    });
  });

  it("returns 403 without reading the cache when the caller lacks evaluation:create", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "denied" });
    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));
    expect(res.status).toBe(403);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe("FORBIDDEN");
    expect(h.findEval).not.toHaveBeenCalled();
  });

  it("returns a fresh cached evaluation without calling the model", async () => {
    h.findEval.mockResolvedValueOnce({ ...row, updatedAt: new Date() });

    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));

    expect(res.status).toBe(200);
    expect(h.evaluate).not.toHaveBeenCalled();
  });

  it("evaluates and upserts on a cache miss", async () => {
    h.findEval.mockResolvedValueOnce(null);
    h.findRoleById.mockResolvedValueOnce({ id: ROLE_ID, requirements: { title: "BE" } });
    h.findCandidateById.mockResolvedValueOnce({ id: CAND_ID, profile: { skills: [] } });
    h.evaluate.mockResolvedValueOnce(result);
    h.upsert.mockResolvedValueOnce({ ...row, updatedAt: new Date() });

    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));

    expect(res.status).toBe(200);
    expect(h.evaluate).toHaveBeenCalledTimes(1);
    expect(h.upsert).toHaveBeenCalledTimes(1);
  });

  it("re-evaluates when the cached row is stale (older than 24h)", async () => {
    const stale = new Date(Date.now() - 25 * 60 * 60 * 1000);
    h.findEval.mockResolvedValueOnce({ ...row, updatedAt: stale });
    h.findRoleById.mockResolvedValueOnce({ id: ROLE_ID, requirements: { title: "BE" } });
    h.findCandidateById.mockResolvedValueOnce({ id: CAND_ID, profile: { skills: [] } });
    h.evaluate.mockResolvedValueOnce(result);
    h.upsert.mockResolvedValueOnce({ ...row, updatedAt: new Date() });

    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));

    expect(res.status).toBe(200);
    expect(h.evaluate).toHaveBeenCalledTimes(1);
  });

  it("returns 400 for an invalid body", async () => {
    const res = await POST(post({ roleId: "not-a-uuid" }));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the role is missing", async () => {
    h.findEval.mockResolvedValueOnce(null);
    h.findRoleById.mockResolvedValueOnce(null);
    h.findCandidateById.mockResolvedValueOnce({ id: CAND_ID, profile: { skills: [] } });

    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));
    expect(res.status).toBe(404);
  });

  it("returns 500 ENGINE_ERROR when evaluation fails", async () => {
    h.findEval.mockResolvedValueOnce(null);
    h.findRoleById.mockResolvedValueOnce({ id: ROLE_ID, requirements: { title: "BE" } });
    h.findCandidateById.mockResolvedValueOnce({ id: CAND_ID, profile: { skills: [] } });
    h.evaluate.mockRejectedValueOnce(new EvaluationEngineError([]));

    const res = await POST(post({ roleId: ROLE_ID, candidateId: CAND_ID }));
    expect(res.status).toBe(500);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe("ENGINE_ERROR");
  });
});
