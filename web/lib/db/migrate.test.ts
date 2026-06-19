import { describe, expect, it } from "vitest";
import { hashMigration, splitStatements } from "./migrate.mjs";

describe("splitStatements", () => {
  it("returns an empty array for blank input", () => {
    expect(splitStatements("")).toEqual([]);
    expect(splitStatements("   \n  ")).toEqual([]);
  });

  it("returns a single statement when there is no breakpoint", () => {
    expect(splitStatements("CREATE TABLE a (id int);")).toEqual([
      "CREATE TABLE a (id int);",
    ]);
  });

  it("splits multiple statements on the breakpoint marker", () => {
    const sql =
      "CREATE TABLE a (id int);\n--> statement-breakpoint\nCREATE TABLE b (id int);";
    expect(splitStatements(sql)).toEqual([
      "CREATE TABLE a (id int);",
      "CREATE TABLE b (id int);",
    ]);
  });

  it("trims whitespace and drops empty segments", () => {
    const sql =
      "  CREATE TABLE a (id int);  \n--> statement-breakpoint\n\n--> statement-breakpoint\nCREATE TABLE b (id int);\n";
    expect(splitStatements(sql)).toEqual([
      "CREATE TABLE a (id int);",
      "CREATE TABLE b (id int);",
    ]);
  });
});

describe("hashMigration", () => {
  it("is a stable 64-char hex SHA-256 of the content", () => {
    const hash = hashMigration("SELECT 1;");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashMigration("SELECT 1;")).toBe(hash);
    expect(hashMigration("SELECT 2;")).not.toBe(hash);
  });
});
