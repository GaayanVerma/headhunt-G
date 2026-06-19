import { beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/env", () => ({
  env: {
    BEDROCK_MODEL_ID: "test-model",
    BEDROCK_PRESCREEN_MODEL_ID: "test-haiku",
    AWS_REGION: "us-east-1",
  },
}));
vi.mock("@/lib/ai/bedrockClient", () => ({ bedrockClient: { send } }));

import { evaluate } from "./evaluate";

const role = {
  title: "Backend Engineer",
  mustHaveSkills: ["Go"],
  niceToHaveSkills: [],
  domains: [],
  responsibilities: [],
};
const candidate = { skills: ["Go"], experiences: [], education: [] };

function toolReply(name: string, input: unknown) {
  return {
    stopReason: "tool_use",
    output: { message: { content: [{ toolUse: { toolUseId: "t1", name, input } }] } },
  };
}

const validResult = {
  overallScore: 82,
  recommendation: "strong_match",
  dimensionScores: { skills: 90, experience: 80, seniority: 75, domain: 85, education: 70 },
  strengths: ["Go"],
  gaps: [],
  rationale: "Fit.",
};

describe("evaluate with pre-screen", () => {
  beforeEach(() => send.mockReset());

  it("skips the full evaluation when the pre-screen rejects", async () => {
    send.mockResolvedValueOnce(toolReply("submit_prescreen", { proceed: false }));

    const result = await evaluate(role, candidate);

    expect(result.recommendation).toBe("not_a_match");
    expect(result.overallScore).toBe(0);
    expect(send).toHaveBeenCalledTimes(1); // only the pre-screen call ran
  });

  it("runs the full evaluation when the pre-screen passes", async () => {
    send
      .mockResolvedValueOnce(toolReply("submit_prescreen", { proceed: true }))
      .mockResolvedValueOnce(toolReply("submit_evaluation", validResult));

    const result = await evaluate(role, candidate);

    expect(result.overallScore).toBe(82);
    expect(send).toHaveBeenCalledTimes(2);
  });
});
