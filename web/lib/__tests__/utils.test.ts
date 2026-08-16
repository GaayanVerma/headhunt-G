import { describe, expect, it } from "vitest";
import { techKey } from "@/lib/utils";

/** Two spellings tick the same chip iff they produce the same key. */
const same = (a: string, b: string) => techKey(a) === techKey(b);

describe("techKey", () => {
  it("ignores case and separators", () => {
    expect(same("React", "react")).toBe(true);
    expect(same("Node.js", "Node JS")).toBe(true);
    expect(same("Next-JS", "nextjs")).toBe(true);
  });

  it("reconciles aliases that share no spelling", () => {
    expect(same("k8s", "Kubernetes")).toBe(true);
    expect(same("REact", "React.js")).toBe(true);
    expect(same("TS", "TypeScript")).toBe(true);
    expect(same("Postgres", "PostgreSQL")).toBe(true);
    expect(same("CI/CD", "cicd")).toBe(true);
    expect(same("Google Cloud Platform", "GCP")).toBe(true);
  });

  it("keeps distinct technologies apart", () => {
    expect(same("C", "C++")).toBe(false);
    expect(same("C#", "C++")).toBe(false);
    expect(same("Java", "JavaScript")).toBe(false);
    expect(same("React", "React Native")).toBe(false);
  });
});
