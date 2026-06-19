import { describe, expect, it, vi } from "vitest";
import { withRetry } from "./utils";

describe("withRetry", () => {
  it("retries once on a cold-start error, then succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("Communications link failure"))
      .mockResolvedValueOnce("ok");

    const result = await withRetry(fn, 1, 0);

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("propagates a non-retryable error immediately", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("syntax error at or near"));

    await expect(withRetry(fn, 1, 0)).rejects.toThrow("syntax error");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("treats a DatabaseResumingException by name as retryable and gives up after exhausting retries", async () => {
    const err = Object.assign(new Error("resuming"), {
      name: "DatabaseResumingException",
    });
    const fn = vi.fn().mockRejectedValue(err);

    await expect(withRetry(fn, 2, 0)).rejects.toThrow("resuming");
    expect(fn).toHaveBeenCalledTimes(3); // initial attempt + 2 retries
  });
});
