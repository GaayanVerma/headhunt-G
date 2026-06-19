import { describe, expect, it } from "vitest";
import { dimensionScoresSchema, evaluationResultSchema } from "./evaluation";

describe("evaluationResultSchema", () => {
  it("accepts a well-formed evaluation", () => {
    const result = evaluationResultSchema.safeParse({
      overallScore: 82,
      recommendation: "strong_match",
      dimensionScores: { skills: 90, experience: 80, seniority: 75, domain: 85, education: 70 },
      strengths: ["Deep React experience"],
      gaps: ["No Go experience"],
      rationale: "Strong overall fit for the role.",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a dimension score outside 0–100", () => {
    const result = dimensionScoresSchema.safeParse({
      skills: 130,
      experience: 80,
      seniority: 75,
      domain: 85,
      education: 70,
    });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown recommendation value", () => {
    const result = evaluationResultSchema.safeParse({
      overallScore: 50,
      recommendation: "maybe",
      dimensionScores: { skills: 50, experience: 50, seniority: 50, domain: 50, education: 50 },
      strengths: [],
      gaps: [],
      rationale: "Unclear.",
    });

    expect(result.success).toBe(false);
  });
});

describe("dimensionScoresSchema boundaries", () => {
  it("accepts the lower and upper bounds (0 and 100)", () => {
    const result = dimensionScoresSchema.safeParse({
      skills: 0,
      experience: 100,
      seniority: 0,
      domain: 100,
      education: 50,
    });

    expect(result.success).toBe(true);
  });

  it("rejects a non-integer dimension score", () => {
    const result = dimensionScoresSchema.safeParse({
      skills: 50.5,
      experience: 50,
      seniority: 50,
      domain: 50,
      education: 50,
    });

    expect(result.success).toBe(false);
  });
});
