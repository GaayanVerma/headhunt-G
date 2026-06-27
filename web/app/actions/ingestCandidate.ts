"use server";

import { CandidateNormalizationError } from "@/lib/ai/errors";
import { normalizeCandidate } from "@/lib/ai/normalizeCandidate";
import { extractTextFromPdf, PdfExtractionError } from "@/lib/parsing/pdf";
import { getCurrentOrgId } from "@/lib/auth/session";
import { createCandidate } from "@/lib/repositories/candidate";
import type { IngestCandidateResult } from "./types";

/**
 * Ingest a candidate from a LinkedIn PDF export or pasted profile text:
 * extract text → normalize to a `CandidateProfile` via Claude → persist
 * (decomposed into the relational candidate + child tables).
 */
export async function ingestCandidate(
  formData: FormData,
): Promise<IngestCandidateResult> {
  try {
    const { rawText, resumeFilename } = await resolveSource(formData);
    if (!rawText.trim()) {
      return { success: false, error: "Provide a PDF file or paste profile text." };
    }

    const profile = await normalizeCandidate(rawText);
    const orgId = await getCurrentOrgId();
    const { candidate } = await createCandidate(orgId, { rawText, profile, resumeFilename });

    return { success: true, candidateId: candidate.id };
  } catch (err) {
    return { success: false, error: describeError(err) };
  }
}

async function resolveSource(
  formData: FormData,
): Promise<{ rawText: string; resumeFilename?: string }> {
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    const buffer = Buffer.from(await file.arrayBuffer());
    return { rawText: await extractTextFromPdf(buffer), resumeFilename: file.name };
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
