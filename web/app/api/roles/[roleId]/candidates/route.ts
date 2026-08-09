import {
  CandidateNormalizationError,
  EvaluationEngineError,
} from "@/lib/ai/errors";
import { evaluate } from "@/lib/ai/evaluate";
import { normalizeCandidate } from "@/lib/ai/normalizeCandidate";
import { candidateProfileSchema, type CandidateProfile } from "@/lib/domain/candidate";
import { extractTextFromPdf, PdfExtractionError } from "@/lib/parsing/pdf";
import { env } from "@/lib/env";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { createCandidate, updateCandidate } from "@/lib/repositories/candidate";
import { upsertEvaluation } from "@/lib/repositories/evaluation";
import { findRoleById, roleRequirementsFromRow } from "@/lib/repositories/role";
import { putResume } from "@/lib/storage/s3";
import { candidateTextSchema, MAX_UPLOAD_BYTES } from "@/lib/validation/forms";

/** A file counts as a structured-JSON upload by extension or MIME type. */
function isJsonFile(file: File): boolean {
  return file.type === "application/json" || file.name.toLowerCase().endsWith(".json");
}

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
  const auth = await authorize(Permission.CandidateCreate);
  if (!auth.ok) return json({ success: false, error: auth.error }, 403);
  if (!auth.viewer.can(Permission.EvaluationCreate)) {
    return json({ success: false, error: "You don't have permission to do that." }, 403);
  }
  const orgId = auth.viewer.orgId;

  const role = await findRoleById(orgId, roleId);
  if (!role) return json({ success: false, error: "Role not found." }, 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ success: false, error: "Expected multipart form data." }, 400);
  }

  let rawText: string;
  let resumeFilename: string | undefined;
  let resumeBuffer: Buffer | undefined;
  let structuredProfile: CandidateProfile | undefined;
  try {
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return json({ success: false, error: "File is larger than 5 MB." }, 413);
      }
      if (isJsonFile(file)) {
        rawText = await file.text();
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          return json({ success: false, error: "That file isn't valid JSON." }, 422);
        }
        const parsed = candidateProfileSchema.safeParse(parsedJson);
        if (!parsed.success) {
          return json(
            { success: false, error: "That JSON doesn't match the expected candidate profile shape." },
            422,
          );
        }
        structuredProfile = parsed.data;
      } else {
        resumeBuffer = Buffer.from(await file.arrayBuffer());
        rawText = await extractTextFromPdf(resumeBuffer);
        resumeFilename = file.name;
      }
    } else {
      const text = form.get("text");
      const parsed = candidateTextSchema.safeParse(typeof text === "string" ? text : "");
      if (!parsed.success) {
        return json(
          { success: false, error: "Attach a PDF/JSON file or paste the candidate's profile text." },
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
    const profile = structuredProfile ?? (await normalizeCandidate(rawText));
    const { candidate } = await createCandidate(orgId, { rawText, profile, resumeFilename });
    if (resumeBuffer) {
      try {
        const resumeKey = await putResume({ orgId, candidateId: candidate.id, body: resumeBuffer });
        await updateCandidate(orgId, candidate.id, { resumeKey });
      } catch {
        // Résumé storage is optional; the candidate is already created.
      }
    }
    const result = await evaluate(roleRequirementsFromRow(role), profile);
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
