import type { Tool } from "@aws-sdk/client-bedrock-runtime";
import { RECOMMENDATIONS } from "@/lib/domain/evaluation";

// Re-export the canonical schema so callers validate against one source of truth.
export { evaluationResultSchema } from "@/lib/domain/evaluation";

const score = { type: "integer", minimum: 0, maximum: 100 };

/**
 * Bedrock tool spec mirroring `evaluationResultSchema` (integer 0–100 scores).
 * The model is forced to call this tool, which guarantees a structured object;
 * Zod is still the authoritative validation gate.
 */
export const EVALUATION_TOOL_SPEC: Tool = {
  toolSpec: {
    name: "submit_evaluation",
    description:
      "Submit the structured candidate evaluation. Call exactly once per request.",
    inputSchema: {
      json: {
        type: "object",
        required: [
          "overallScore",
          "recommendation",
          "dimensionScores",
          "strengths",
          "gaps",
          "rationale",
        ],
        properties: {
          overallScore: score,
          recommendation: { type: "string", enum: [...RECOMMENDATIONS] },
          dimensionScores: {
            type: "object",
            required: ["skills", "experience", "seniority", "domain", "education"],
            properties: {
              skills: score,
              experience: score,
              seniority: score,
              domain: score,
              education: score,
            },
          },
          strengths: { type: "array", items: { type: "string" } },
          gaps: { type: "array", items: { type: "string" } },
          rationale: { type: "string" },
        },
      },
    },
  },
};

/** Cheap pre-screen tool: a single boolean gate before a full evaluation. */
export const PRESCREEN_TOOL_SPEC: Tool = {
  toolSpec: {
    name: "submit_prescreen",
    description:
      "Decide whether this candidate is plausibly worth a full evaluation.",
    inputSchema: {
      json: {
        type: "object",
        required: ["proceed"],
        properties: {
          proceed: {
            type: "boolean",
            description: "false only if the candidate is clearly outside the role.",
          },
          reason: { type: "string" },
        },
      },
    },
  },
};
