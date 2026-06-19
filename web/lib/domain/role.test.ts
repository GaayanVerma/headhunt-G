import { describe, expect, it } from "vitest";
import { roleRequirementsSchema } from "./role";

describe("roleRequirementsSchema", () => {
  it("parses a fully specified role", () => {
    const parsed = roleRequirementsSchema.parse({
      title: "Backend Engineer",
      seniority: "senior",
      mustHaveSkills: ["Go"],
      niceToHaveSkills: ["Kafka"],
      minYearsExperience: 5,
      domains: ["fintech"],
      responsibilities: ["Own services"],
      location: "Remote",
    });

    expect(parsed.title).toBe("Backend Engineer");
    expect(parsed.mustHaveSkills).toEqual(["Go"]);
  });

  it("applies array defaults when optional fields are omitted", () => {
    const parsed = roleRequirementsSchema.parse({ title: "PM" });

    expect(parsed.mustHaveSkills).toEqual([]);
    expect(parsed.niceToHaveSkills).toEqual([]);
    expect(parsed.domains).toEqual([]);
    expect(parsed.responsibilities).toEqual([]);
  });

  it("rejects a missing title", () => {
    const result = roleRequirementsSchema.safeParse({ mustHaveSkills: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a negative minYearsExperience", () => {
    const result = roleRequirementsSchema.safeParse({
      title: "X",
      minYearsExperience: -1,
    });
    expect(result.success).toBe(false);
  });
});
