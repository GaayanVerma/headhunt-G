import { describe, expect, it } from "vitest";
import type { DimensionScores } from "@/lib/domain/evaluation";
import { filterRanked, parseFilterParams } from "./filter";

const dims = (n: number): DimensionScores => ({
  skills: n,
  experience: n,
  seniority: n,
  domain: n,
  education: n,
});

const rows = [
  { overallScore: 90, dimensionScores: { ...dims(80), skills: 95 } },
  { overallScore: 60, dimensionScores: { ...dims(50), skills: 40 } },
  { overallScore: 30, dimensionScores: dims(20) },
];

describe("parseFilterParams", () => {
  it("parses and clamps numeric params and validates the dimension", () => {
    expect(parseFilterParams({ minScore: "70", dimension: "skills", dimensionMin: "120" })).toEqual({
      minScore: 70,
      dimension: "skills",
      dimensionMin: 100,
    });
  });

  it("ignores invalid dimension and non-numeric scores", () => {
    expect(parseFilterParams({ minScore: "abc", dimension: "height" })).toEqual({
      minScore: undefined,
      dimension: undefined,
      dimensionMin: undefined,
    });
  });
});

describe("filterRanked", () => {
  it("filters by minimum overall score", () => {
    expect(filterRanked(rows, { minScore: 60 })).toHaveLength(2);
  });

  it("filters by a per-dimension minimum", () => {
    const result = filterRanked(rows, { dimension: "skills", dimensionMin: 90 });
    expect(result).toHaveLength(1);
    expect(result[0].overallScore).toBe(90);
  });

  it("returns all rows when no filters are set", () => {
    expect(filterRanked(rows, {})).toHaveLength(3);
  });

  it("ignores a dimension minimum when no dimension is selected", () => {
    expect(filterRanked(rows, { dimensionMin: 90 })).toHaveLength(3);
  });
});
