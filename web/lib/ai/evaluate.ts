import { z } from "zod";
import type { CandidateProfile } from "@/lib/domain/candidate";
import {
  evaluationResultSchema,
  RECOMMENDATIONS,
  type EvaluationResult,
} from "@/lib/domain/evaluation";
import type { RoleRequirements } from "@/lib/domain/role";
import { generateStructured } from "./generateStructured";
import { model, prescreenModel } from "./provider";
import { buildEvaluationMessages, buildPrescreenMessages } from "./prompt";

const prescreenSchema = z.object({ proceed: z.boolean() });

// Lenient schema for the model call: scores uncapped so `clampEvaluation` can
// repair out-of-range values before strict validation, rather than forcing a retry.
const lenientScore = z.number();
const lenientEvaluationSchema = z.object({
  overallScore: lenientScore,
  recommendation: z.enum(RECOMMENDATIONS),
  dimensionScores: z.object({
    skills: lenientScore,
    experience: lenientScore,
    seniority: lenientScore,
    domain: lenientScore,
    education: lenientScore,
  }),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  rationale: z.string(),
});

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Clamp/round scores into the schema's integer 0–100 range before validation. */
function clampEvaluation(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = { ...r };
  if (typeof r.overallScore === "number") out.overallScore = clamp(r.overallScore);
  if (r.dimensionScores && typeof r.dimensionScores === "object") {
    const ds = r.dimensionScores as Record<string, unknown>;
    out.dimensionScores = Object.fromEntries(
      Object.entries(ds).map(([k, v]) => [k, typeof v === "number" ? clamp(v) : v]),
    );
  }
  return out;
}

const PRESCREEN_REJECTION: EvaluationResult = {
  overallScore: 0,
  recommendation: "not_a_match",
  dimensionScores: { skills: 0, experience: 0, seniority: 0, domain: 0, education: 0 },
  strengths: [],
  gaps: ["Pre-screen: clearly outside role requirements."],
  rationale: "Pre-screen: clearly outside role requirements.",
};

async function shouldProceed(
  role: RoleRequirements,
  candidate: CandidateProfile,
): Promise<boolean> {
  if (!prescreenModel) return true;
  const { system, prompt } = buildPrescreenMessages(role, candidate);
  const { proceed } = await generateStructured({
    model: prescreenModel,
    schema: prescreenSchema,
    system,
    prompt,
  });
  return proceed;
}

/**
 * Evaluate a candidate against a role into a validated {@link EvaluationResult}.
 * Optionally runs a cheap pre-screen (when `ANTHROPIC_PRESCREEN_MODEL` is set)
 * that short-circuits clear non-matches before the full evaluation.
 */
export async function evaluate(
  role: RoleRequirements,
  candidate: CandidateProfile,
): Promise<EvaluationResult> {
  if (prescreenModel) {
    const proceed = await shouldProceed(role, candidate);
    if (!proceed) return PRESCREEN_REJECTION;
  }

  const { system, prompt } = buildEvaluationMessages(role, candidate);
  return generateStructured({
    model,
    schema: evaluationResultSchema,
    genSchema: lenientEvaluationSchema,
    normalize: clampEvaluation,
    system,
    prompt,
  });
}
