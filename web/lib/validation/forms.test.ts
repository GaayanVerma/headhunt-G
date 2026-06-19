import { describe, expect, it } from "vitest";
import { candidateTextSchema, createRoleSchema } from "./forms";

describe("createRoleSchema", () => {
  it("accepts a valid role", () => {
    const result = createRoleSchema.safeParse({
      title: "Senior Backend Engineer",
      rawJd: "We are hiring a backend engineer with Go and AWS experience.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty title", () => {
    const result = createRoleSchema.safeParse({ title: "  ", rawJd: "a".repeat(20) });
    expect(result.success).toBe(false);
  });

  it("rejects a too-short job description", () => {
    const result = createRoleSchema.safeParse({ title: "Role", rawJd: "short" });
    expect(result.success).toBe(false);
  });

  it("rejects a job description over the 50k character limit", () => {
    const result = createRoleSchema.safeParse({ title: "Role", rawJd: "x".repeat(50_001) });
    expect(result.success).toBe(false);
  });
});

describe("candidateTextSchema", () => {
  it("rejects empty text and accepts real content", () => {
    expect(candidateTextSchema.safeParse("   ").success).toBe(false);
    expect(candidateTextSchema.safeParse("Ada Okonkwo — Staff Engineer").success).toBe(true);
  });
});
