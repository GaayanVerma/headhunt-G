import { z } from "zod";
import type { CandidateProfile } from "@/lib/domain/candidate";
import {
  evaluationResultSchema,
  type EvaluationResult,
} from "@/lib/domain/evaluation";
import type { RoleRequirements } from "@/lib/domain/role";
import { env } from "@/lib/env";
import { converseWithTool } from "./converseWithTool";
import { EVALUATION_TOOL_SPEC, PRESCREEN_TOOL_SPEC } from "./evaluationTool";
import { buildEvaluationMessages, buildPrescreenMessages } from "./prompt";

const prescreenSchema = z.object({ proceed: z.boolean() });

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
  modelId: string,
): Promise<boolean> {
  const { system, messages } = buildPrescreenMessages(role, candidate);
  const { proceed } = await converseWithTool({
    modelId,
    system,
    messages,
    toolSpec: PRESCREEN_TOOL_SPEC,
    schema: prescreenSchema,
    retries: 1,
  });
  return proceed;
}

/**
 * Evaluate a candidate against a role into a validated {@link EvaluationResult}.
 * Optionally runs a cheap pre-screen (when `BEDROCK_PRESCREEN_MODEL_ID` is set)
 * that short-circuits clear non-matches before the full evaluation.
 */
export async function evaluate(
  role: RoleRequirements,
  candidate: CandidateProfile,
): Promise<EvaluationResult> {
  if (env.BEDROCK_PRESCREEN_MODEL_ID) {
    const proceed = await shouldProceed(
      role,
      candidate,
      env.BEDROCK_PRESCREEN_MODEL_ID,
    );
    if (!proceed) return PRESCREEN_REJECTION;
  }

  const { system, messages } = buildEvaluationMessages(role, candidate);
  return converseWithTool({
    modelId: env.BEDROCK_MODEL_ID,
    system,
    messages,
    toolSpec: EVALUATION_TOOL_SPEC,
    schema: evaluationResultSchema,
    normalize: clampEvaluation,
  });
}
