import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ authorize: vi.fn(), setReadiness: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/repositories/evaluation", () => ({ setEvaluationReadiness: h.setReadiness }));

import { updateEvaluationReadinessAction } from "../updateEvaluationReadiness";

const dimension = (over: Record<string, unknown> = {}) => ({
  dimension: "ownership",
  score: 80,
  summary: "Drove the payments migration end to end.",
  evidence: ["Led the cutover"],
  ...over,
});

const valid = { recommendation: "strong_match", dimensions: [dimension()] };

describe("updateEvaluationReadinessAction", () => {
  beforeEach(() => {
    h.authorize.mockReset();
    h.setReadiness.mockReset();
    h.authorize.mockResolvedValue({ ok: true, viewer: { orgId: "org-a" } });
  });

  it("returns a permission error without touching the repo when denied", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "You don't have permission to do that." });
    const res = await updateEvaluationReadinessAction("e1", valid);
    expect(res).toEqual({ success: false, error: "You don't have permission to do that." });
    expect(h.setReadiness).not.toHaveBeenCalled();
  });

  it("validates and writes the readiness rows (org-scoped)", async () => {
    h.setReadiness.mockResolvedValueOnce({ id: "e1", candidateId: "c1", roleId: "r1" });
    const res = await updateEvaluationReadinessAction("e1", valid);

    expect(res).toEqual({ success: true });
    expect(h.setReadiness).toHaveBeenCalledWith("org-a", "e1", {
      recommendation: "strong_match",
      dimensions: [dimension()],
    });
  });

  it("reports an evaluation outside the caller's org as not found", async () => {
    h.setReadiness.mockResolvedValueOnce(null);
    const res = await updateEvaluationReadinessAction("other-org-eval", valid);
    expect(res).toEqual({ success: false, error: "Evaluation not found." });
  });

  it.each([
    ["score above 100", { dimensions: [dimension({ score: 101 })] }],
    ["a fractional score", { dimensions: [dimension({ score: 80.5 })] }],
    ["a missing score", { dimensions: [dimension({ score: Number.NaN })] }],
    ["an empty summary", { dimensions: [dimension({ summary: "  " })] }],
    ["an unknown dimension", { dimensions: [dimension({ dimension: "grit" })] }],
    ["no dimensions at all", { dimensions: [] }],
    ["a duplicated dimension", { dimensions: [dimension(), dimension()] }],
    ["an unknown recommendation", { recommendation: "great" }],
  ])("rejects %s without writing", async (_label, override) => {
    const res = await updateEvaluationReadinessAction("e1", { ...valid, ...override });
    expect(res.success).toBe(false);
    expect(h.setReadiness).not.toHaveBeenCalled();
  });

  it("surfaces a friendly message when the write fails", async () => {
    h.setReadiness.mockRejectedValueOnce(new Error("boom"));
    const res = await updateEvaluationReadinessAction("e1", valid);
    expect(res).toEqual({ success: false, error: "Couldn't save changes. Please try again." });
  });
});
