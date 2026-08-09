import { z } from "zod";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { candidateProfileSchema } from "@/lib/domain/candidate";
import { evaluationResultSchema } from "@/lib/domain/evaluation";
import { createCandidate } from "@/lib/repositories/candidate";
import { upsertEvaluation } from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";

export const runtime = "nodejs";

/**
 * Programmatic ingestion endpoint for pre-structured candidate + evaluation
 * payloads (e.g. from extract's samples/export_to_headhunt.py CLI export).
 * Unlike POST /api/roles/[roleId]/candidates, this route does NOT run AI
 * normalization/evaluation — the caller has already produced JSON matching
 * candidateProfileSchema/evaluationResultSchema exactly, so this route just
 * validates and persists it via the same repository functions the AI-driven
 * route uses.
 */
const ingestBodySchema = z.object({
  candidateProfile: candidateProfileSchema,
  evaluationResult: evaluationResultSchema,
  model: z.string().min(1),
  rawText: z.string().min(1),
  resumeFilename: z.string().optional(),
});

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

export async function POST(
  request: Request,
  ctx: { params: Promise<{ roleId: string }> },
): Promise<Response> {
  const { roleId } = await ctx.params;
  const auth = await authorize(Permission.CandidateCreate);
  if (!auth.ok) return json({ success: false, error: auth.error }, 403);
  const orgId = auth.viewer.orgId;

  const role = await findRoleById(orgId, roleId);
  if (!role) return json({ success: false, error: "Role not found." }, 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, error: "Expected a JSON body." }, 400);
  }

  const parsed = ingestBodySchema.safeParse(body);
  if (!parsed.success) {
    return json(
      { success: false, error: "Payload failed validation.", issues: parsed.error.issues },
      422,
    );
  }
  const { candidateProfile, evaluationResult, model, rawText, resumeFilename } = parsed.data;

  try {
    const { candidate } = await createCandidate(orgId, {
      rawText,
      profile: candidateProfile,
      resumeFilename,
    });
    const evaluation = await upsertEvaluation(orgId, {
      roleId,
      candidateId: candidate.id,
      result: evaluationResult,
      model,
    });
    return json(
      { success: true, data: { candidateId: candidate.id, evaluationId: evaluation.id } },
      201,
    );
  } catch {
    return json(
      { success: false, error: "Unexpected error while ingesting the candidate." },
      500,
    );
  }
}
