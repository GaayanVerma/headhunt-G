import { describe, expect, it } from "vitest";
import { candidateProfileSchema } from "./candidate";

describe("candidateProfileSchema", () => {
  it("parses a full profile with experiences and education", () => {
    const parsed = candidateProfileSchema.parse({
      name: "Ada",
      headline: "Staff Engineer",
      location: "Lagos",
      summary: "Backend specialist",
      skillGroups: [{ label: "Languages", skills: ["Go", "PostgreSQL"] }],
      experiences: [{ title: "Engineer", company: "Acme", startDate: "2019" }],
      education: [{ school: "MIT", degree: "BSc", field: "CS", year: "2015" }],
      projects: [],
      externalSources: [],
      totalYearsExperience: 8,
    });

    expect(parsed.experiences).toHaveLength(1);
    expect(parsed.education[0].school).toBe("MIT");
  });

  it("parses a minimal profile with explicit empty collections", () => {
    const parsed = candidateProfileSchema.parse({
      experiences: [],
      education: [],
      skillGroups: [],
      projects: [],
      externalSources: [],
    });

    expect(parsed.skillGroups).toEqual([]);
    expect(parsed.experiences).toEqual([]);
    expect(parsed.education).toEqual([]);
    expect(parsed.projects).toEqual([]);
    expect(parsed.externalSources).toEqual([]);
    expect(parsed.name).toBeUndefined();
  });

  it("rejects an education entry missing the required school", () => {
    const result = candidateProfileSchema.safeParse({
      education: [{ degree: "BSc" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a negative totalYearsExperience", () => {
    const result = candidateProfileSchema.safeParse({ totalYearsExperience: -3 });
    expect(result.success).toBe(false);
  });
});
