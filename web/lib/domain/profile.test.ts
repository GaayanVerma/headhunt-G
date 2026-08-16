import { describe, expect, it } from "vitest";
import { overallReadinessScore, readinessBand } from "./profile";

describe("overallReadinessScore", () => {
  it("is the mean of the dimension scores", () => {
    expect(overallReadinessScore([80, 70, 90, 60])).toBe(75);
  });

  it("rounds to a whole number, matching the integer column", () => {
    expect(overallReadinessScore([80, 81])).toBe(81); // 80.5 → 81
    expect(overallReadinessScore([80, 70, 71])).toBe(74); // 73.67 → 74
  });

  it("averages only the dimensions present, so a partial set still scores", () => {
    expect(overallReadinessScore([90, 70])).toBe(80);
  });

  it("is 0 with no dimensions", () => {
    expect(overallReadinessScore([])).toBe(0);
  });
});

describe("readinessBand", () => {
  it("maps scores to their band at each threshold", () => {
    expect(readinessBand(0)).toBe("Low");
    expect(readinessBand(39)).toBe("Low");
    expect(readinessBand(40)).toBe("Med");
    expect(readinessBand(59)).toBe("Med");
    expect(readinessBand(60)).toBe("High");
    expect(readinessBand(84)).toBe("High");
    expect(readinessBand(85)).toBe("Exceptional");
    expect(readinessBand(100)).toBe("Exceptional");
  });
});
