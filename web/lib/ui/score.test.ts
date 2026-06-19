import { describe, expect, it } from "vitest";
import { barScale, recommendationMeta, scoreTier } from "./score";

describe("scoreTier", () => {
  it("maps scores to tiers at the boundaries", () => {
    expect(scoreTier(100)).toBe("high");
    expect(scoreTier(75)).toBe("high");
    expect(scoreTier(74)).toBe("mid");
    expect(scoreTier(50)).toBe("mid");
    expect(scoreTier(49)).toBe("low");
    expect(scoreTier(0)).toBe("low");
  });
});

describe("recommendationMeta", () => {
  it("maps every recommendation to a label and tone class", () => {
    expect(recommendationMeta("strong_match")).toEqual({
      label: "Strong match",
      toneClass: "rec--strong",
    });
    expect(recommendationMeta("possible_match").toneClass).toBe("rec--possible");
    expect(recommendationMeta("weak_match").toneClass).toBe("rec--weak");
    expect(recommendationMeta("not_a_match")).toEqual({
      label: "Not a match",
      toneClass: "rec--not",
    });
  });
});

describe("barScale", () => {
  it("normalises 0–100 into a 0–1 fraction and clamps out-of-range", () => {
    expect(barScale(0)).toBe(0);
    expect(barScale(50)).toBe(0.5);
    expect(barScale(100)).toBe(1);
    expect(barScale(150)).toBe(1);
    expect(barScale(-20)).toBe(0);
  });
});
