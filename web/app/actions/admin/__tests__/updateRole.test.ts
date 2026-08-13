import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ authorize: vi.fn(), update: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/viewer", () => ({ authorize: h.authorize }));
vi.mock("@/lib/repositories/role", () => ({ updateRole: h.update }));

import { updateRoleAction } from "../updateRole";

const valid = {
  title: "Backend Engineer",
  rawJd: "Build distributed services.",
  seniority: "senior",
  minYearsExperience: 5,
  location: "Remote",
  mustHaveSkills: ["Go"],
  niceToHaveSkills: [],
  domains: [],
  responsibilities: [],
};

describe("updateRoleAction", () => {
  beforeEach(() => {
    h.authorize.mockReset();
    h.update.mockReset();
    h.authorize.mockResolvedValue({ ok: true, viewer: { orgId: "org-a" } });
  });

  it("returns a permission error without touching the repo when denied", async () => {
    h.authorize.mockResolvedValueOnce({ ok: false, error: "You don't have permission to do that." });
    const res = await updateRoleAction("r1", valid);
    expect(res).toEqual({ success: false, error: "You don't have permission to do that." });
    expect(h.update).not.toHaveBeenCalled();
  });

  it("validates and saves, scoped to the caller's org", async () => {
    h.update.mockResolvedValueOnce({ id: "r1" });
    const res = await updateRoleAction("r1", valid);
    expect(res).toEqual({ success: true });
    expect(h.update).toHaveBeenCalledWith(
      "org-a",
      "r1",
      expect.objectContaining({ title: "Backend Engineer", mustHaveSkills: ["Go"] }),
    );
  });

  it("rejects invalid input without touching the repo", async () => {
    const res = await updateRoleAction("r1", { ...valid, title: "" });
    expect(res.success).toBe(false);
    expect(h.update).not.toHaveBeenCalled();
  });

  it("returns not-found when the role is not in the org", async () => {
    h.update.mockResolvedValueOnce(null);
    const res = await updateRoleAction("r1", valid);
    expect(res).toEqual({ success: false, error: "Role not found." });
  });
});
