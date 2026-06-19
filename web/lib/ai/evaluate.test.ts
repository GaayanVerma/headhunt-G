import { beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/env", () => ({
  env: { BEDROCK_MODEL_ID: "test-model", AWS_REGION: "us-east-1" },
}));
vi.mock("@/lib/ai/bedrockClient", () => ({ bedrockClient: { send } }));

import { EvaluationEngineError } from "./errors";
import { evaluate } from "./evaluate";
import { buildEvaluationMessages, FAIRNESS_GUARDRAIL } from "./prompt";

const role = {
  title: "Backend Engineer",
  mustHaveSkills: ["Go"],
  niceToHaveSkills: [],
  domains: [],
  responsibilities: [],
};
const candidate = { skills: ["Go"], experiences: [], education: [] };

function toolReply(input: unknown) {
  return {
    stopReason: "tool_use",
    output: {
      message: {
        content: [{ toolUse: { toolUseId: "t1", name: "submit_evaluation", input } }],
      },
    },
  };
}

const validResult = {
  overallScore: 82,
  recommendation: "strong_match",
  dimensionScores: { skills: 90, experience: 80, seniority: 75, domain: 85, education: 70 },
  strengths: ["Deep Go experience"],
  gaps: ["No Kubernetes"],
  rationale: "Strong overall fit for the role.",
};

describe("evaluate", () => {
  beforeEach(() => send.mockReset());

  it("returns an EvaluationResult for a valid tool response", async () => {
    send.mockResolvedValueOnce(toolReply(validResult));

    const result = await evaluate(role, candidate);

    expect(result.overallScore).toBe(82);
    expect(result.recommendation).toBe("strong_match");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("retries on a schema mismatch and succeeds on the next attempt", async () => {
    const missingScore = {
      recommendation: "strong_match",
      dimensionScores: validResult.dimensionScores,
      strengths: validResult.strengths,
      gaps: validResult.gaps,
      rationale: validResult.rationale,
    };
    send
      .mockResolvedValueOnce(toolReply(missingScore))
      .mockResolvedValueOnce(toolReply(validResult));

    const result = await evaluate(role, candidate);

    expect(result.overallScore).toBe(82);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("throws EvaluationEngineError after exhausting retries", async () => {
    send.mockResolvedValue(toolReply({ recommendation: "strong_match" }));

    await expect(evaluate(role, candidate)).rejects.toBeInstanceOf(
      EvaluationEngineError,
    );
    expect(send).toHaveBeenCalledTimes(4); // initial attempt + 3 retries
  });

  it("clamps out-of-range scores into [0, 100]", async () => {
    send.mockResolvedValueOnce(
      toolReply({
        ...validResult,
        overallScore: 150,
        dimensionScores: { ...validResult.dimensionScores, skills: 120 },
      }),
    );

    const result = await evaluate(role, candidate);

    expect(result.overallScore).toBe(100);
    expect(result.dimensionScores.skills).toBe(100);
  });

  it("includes the fairness guardrail in the system prompt", () => {
    const { system } = buildEvaluationMessages(role, candidate);
    const text = system.map((b) => ("text" in b ? b.text : "")).join("\n");

    expect(text).toContain(FAIRNESS_GUARDRAIL);
    expect(text).toContain("decision-support tool only");
  });
});
