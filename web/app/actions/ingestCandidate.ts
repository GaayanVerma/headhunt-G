"use server";

import { CandidateNormalizationError } from "@/lib/ai/errors";
import { normalizeCandidate } from "@/lib/ai/normalizeCandidate";
import { extractTextFromPdf, PdfExtractionError } from "@/lib/parsing/pdf";
import { Permission } from "@/lib/auth/permissions";
import { authorize } from "@/lib/auth/viewer";
import { createCandidate, updateCandidate } from "@/lib/repositories/candidate";
import { putResume } from "@/lib/storage/s3";
import type { IngestCandidateResult } from "./types";

/**
 * Ingest a candidate from a LinkedIn PDF export or pasted profile text:
 * extract text → normalize to a `CandidateProfile` via Claude → persist
 * (decomposed into the relational candidate + child tables). When a PDF was
 * uploaded, the file is also stored in S3 (best-effort — a missing bucket or
 * upload failure never blocks ingest).
 */
export async function ingestCandidate(
  formData: FormData,
): Promise<IngestCandidateResult> {
  const auth = await authorize(Permission.CandidateCreate);
  if (!auth.ok) return { success: false, error: auth.error };

  try {
    const { rawText, resumeFilename, fileBuffer } = await resolveSource(formData);
    if (!rawText.trim()) {
      return { success: false, error: "Provide a PDF file or paste profile text." };
    }

    const profile = await normalizeCandidate(rawText);
    const orgId = auth.viewer.orgId;
    const { candidate } = await createCandidate(orgId, { rawText, profile, resumeFilename });

    if (fileBuffer) {
      await storeResume(orgId, candidate.id, fileBuffer);
    }

    return { success: true, candidateId: candidate.id };
  } catch (err) {
    return { success: false, error: describeError(err) };
  }
}

/** Best-effort résumé upload; logs nothing user-facing and never throws. */
async function storeResume(orgId: string, candidateId: string, body: Buffer): Promise<void> {
  try {
    const resumeKey = await putResume({ orgId, candidateId, body });
    await updateCandidate(orgId, candidateId, { resumeKey });
  } catch {
    // Résumé storage is optional; the candidate is already created.
  }
}

async function resolveSource(
  formData: FormData,
): Promise<{ rawText: string; resumeFilename?: string; fileBuffer?: Buffer }> {
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    return { rawText: await extractTextFromPdf(fileBuffer), resumeFilename: file.name, fileBuffer };
  }
  const text = formData.get("text");
  return { rawText: typeof text === "string" ? text : "" };
}

function describeError(err: unknown): string {
  if (err instanceof PdfExtractionError) {
    return "We couldn't read that PDF. Re-export it or paste the profile text instead.";
  }
  if (err instanceof CandidateNormalizationError) {
    return "We couldn't structure that profile. Check the text and try again.";
  }
  return "Something went wrong while adding the candidate. Please try again.";
}
