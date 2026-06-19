import { z } from "zod";
import { EvaluationEngineError } from "@/lib/ai/errors";
import { evaluate } from "@/lib/ai/evaluate";
import { env } from "@/lib/env";
import { getCurrentOrgId } from "@/lib/auth/session";
import { findCandidateById } from "@/lib/repositories/candidate";
import {
  findEvaluationByRoleAndCandidate,
  upsertEvaluation,
} from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";

// unpdf/Bedrock need the Node runtime; evaluation can take longer than the
// default function timeout, especially on an Aurora cold start.
export const runtime = "nodejs";
// 5 min — the Hobby+Fluid ceiling; Sonnet structured calls can run 15–25s each.
export const maxDuration = 300;

const bodySchema = z.object({
  roleId: z.uuid(),
  candidateId: z.uuid(),
});

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

type ErrorCode = "VALIDATION_ERROR" | "NOT_FOUND" | "ENGINE_ERROR";

function errorResponse(code: ErrorCode, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse("VALIDATION_ERROR", "Request body must be JSON.", 400);
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(
      "VALIDATION_ERROR",
      "roleId and candidateId must be valid UUIDs.",
      400,
    );
  }
  const { roleId, candidateId } = parsed.data;

  try {
    const orgId = await getCurrentOrgId();
    const cached = await findEvaluationByRoleAndCandidate(orgId, roleId, candidateId);
    if (
      cached &&
      Date.now() - new Date(cached.updatedAt).getTime() < CACHE_TTL_MS
    ) {
      return Response.json(cached, { status: 200 });
    }

    const [role, candidate] = await Promise.all([
      findRoleById(orgId, roleId),
      findCandidateById(orgId, candidateId),
    ]);
    if (!role) return errorResponse("NOT_FOUND", "Role not found.", 404);
    if (!candidate) return errorResponse("NOT_FOUND", "Candidate not found.", 404);
    if (!role.requirements) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Role has no structured requirements; ingest it first.",
        422,
      );
    }
    if (!candidate.profile) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Candidate has no structured profile; ingest it first.",
        422,
      );
    }

    const result = await evaluate(role.requirements, candidate.profile);
    const row = await upsertEvaluation(orgId, {
      roleId,
      candidateId,
      result,
      model: env.ANTHROPIC_MODEL,
    });
    return Response.json(row, { status: 200 });
  } catch (err) {
    // Never leak Bedrock/AWS internals to the caller.
    if (err instanceof EvaluationEngineError) {
      return errorResponse("ENGINE_ERROR", "Evaluation failed. Please retry.", 500);
    }
    return errorResponse("ENGINE_ERROR", "Unexpected error during evaluation.", 500);
  }
}
