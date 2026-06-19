import {
  CandidateNormalizationError,
  EvaluationEngineError,
} from "@/lib/ai/errors";
import { evaluate } from "@/lib/ai/evaluate";
import { normalizeCandidate } from "@/lib/ai/normalizeCandidate";
import { extractTextFromPdf, PdfExtractionError } from "@/lib/parsing/pdf";
import { env } from "@/lib/env";
import { getCurrentOrgId } from "@/lib/auth/session";
import { createCandidate } from "@/lib/repositories/candidate";
import { upsertEvaluation } from "@/lib/repositories/evaluation";
import { findRoleById } from "@/lib/repositories/role";
import { candidateTextSchema, MAX_UPLOAD_BYTES } from "@/lib/validation/forms";

export const runtime = "nodejs";
// 5 min — the Hobby+Fluid ceiling; this route makes two Sonnet calls (normalize + evaluate).
export const maxDuration = 300;

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

export async function POST(
  request: Request,
  ctx: { params: Promise<{ roleId: string }> },
): Promise<Response> {
  const { roleId } = await ctx.params;
  const orgId = await getCurrentOrgId();

  const role = await findRoleById(orgId, roleId);
  if (!role) return json({ success: false, error: "Role not found." }, 404);
  if (!role.requirements) {
    return json(
      { success: false, error: "This role has no structured requirements yet." },
      422,
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ success: false, error: "Expected multipart form data." }, 400);
  }

  let rawText: string;
  try {
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return json({ success: false, error: "PDF is larger than 5 MB." }, 413);
      }
      rawText = await extractTextFromPdf(Buffer.from(await file.arrayBuffer()));
    } else {
      const text = form.get("text");
      const parsed = candidateTextSchema.safeParse(typeof text === "string" ? text : "");
      if (!parsed.success) {
        return json(
          { success: false, error: "Attach a PDF or paste the candidate's profile text." },
          400,
        );
      }
      rawText = parsed.data;
    }
  } catch (err) {
    if (err instanceof PdfExtractionError) {
      return json(
        { success: false, error: "Couldn't read that PDF. Re-export it or paste the text instead." },
        422,
      );
    }
    return json({ success: false, error: "Could not read the candidate input." }, 400);
  }

  try {
    const profile = await normalizeCandidate(rawText);
    const candidate = await createCandidate(orgId, {
      name: profile.name,
      headline: profile.headline,
      rawText,
      profile,
    });
    const result = await evaluate(role.requirements, profile);
    const evaluation = await upsertEvaluation(orgId, {
      roleId,
      candidateId: candidate.id,
      result,
      model: env.ANTHROPIC_MODEL,
    });
    return json(
      { success: true, data: { candidateId: candidate.id, evaluationId: evaluation.id } },
      201,
    );
  } catch (err) {
    if (err instanceof CandidateNormalizationError) {
      return json(
        { success: false, error: "Couldn't structure that profile. Check the text and try again." },
        422,
      );
    }
    if (err instanceof EvaluationEngineError) {
      return json({ success: false, error: "Evaluation failed. Please retry." }, 500);
    }
    return json(
      { success: false, error: "Unexpected error while adding the candidate." },
      500,
    );
  }
}
