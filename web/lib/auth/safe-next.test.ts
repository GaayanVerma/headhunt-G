import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next";

const FALLBACK = "/roles";

describe("safeNextPath", () => {
  it("keeps a same-origin path", () => {
    expect(safeNextPath("/accept-invitation/abc", FALLBACK)).toBe("/accept-invitation/abc");
  });

  it("keeps a path with a query string", () => {
    expect(safeNextPath("/roles?added=1", FALLBACK)).toBe("/roles?added=1");
  });

  it.each([
    ["an absolute url", "https://evil.example/pwn"],
    ["a protocol-relative url", "//evil.example/pwn"],
    ["a javascript url", "javascript:alert(1)"],
    ["a backslash-prefixed path", "/\\evil.example"],
    ["a path containing a backslash", "/roles\\@evil.example"],
    ["a path with a newline", "/roles\n/evil"],
    ["a path with a tab", "/roles\t/evil"],
    ["a relative path", "roles"],
    ["an empty string", ""],
  ])("rejects %s", (_label, value) => {
    expect(safeNextPath(value, FALLBACK)).toBe(FALLBACK);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["an array (repeated query param)", ["/a", "/b"]],
    ["a number", 42],
  ])("rejects %s", (_label, value) => {
    expect(safeNextPath(value, FALLBACK)).toBe(FALLBACK);
  });
});
