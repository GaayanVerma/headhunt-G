import {
  candidateProfileSchema,
  type CandidateProfile,
} from "@/lib/domain/candidate";
import { structuredConverse } from "./converse";
import { CandidateNormalizationError } from "./errors";
import { buildNormalizeCandidatePrompt } from "./prompts/normalizeCandidate";

/**
 * Normalize raw LinkedIn export / pasted profile text into a validated
 * {@link CandidateProfile} using Claude on Bedrock. Retries on schema mismatch;
 * throws {@link CandidateNormalizationError} if the model never produces a
 * conforming response.
 */
export async function normalizeCandidate(
  rawText: string,
): Promise<CandidateProfile> {
  return structuredConverse({
    schema: candidateProfileSchema,
    prompt: buildNormalizeCandidatePrompt(rawText),
    onExhausted: (issues) => new CandidateNormalizationError(issues),
  });
}
