import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ orgId: vi.fn(), updateCand: vi.fn(), setColl: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getCurrentOrgId: h.orgId }));
vi.mock("@/lib/repositories/candidate", () => ({
  updateCandidate: h.updateCand,
  setCandidateCollections: h.setColl,
}));

import { updateCandidateAction } from "./updateCandidate";

const valid = {
  scalars: {
    name: "Ada",
    headline: null,
    location: null,
    summary: null,
    narrative: null,
    photoUrl: null,
    totalYearsExperience: 8,
  },
  collections: {
    experiences: [{ title: "Engineer" }],
    education: [],
    skillGroups: [{ label: "Languages", skills: ["Go"] }],
    projects: [],
    externalSources: [],
  },
};

describe("updateCandidateAction", () => {
  beforeEach(() => {
    h.orgId.mockReset();
    h.updateCand.mockReset();
    h.setColl.mockReset();
    h.orgId.mockResolvedValue("org-a");
  });

  it("validates, updates scalars and replaces collections (org-scoped)", async () => {
    h.updateCand.mockResolvedValueOnce({ id: "c1" });
    h.setColl.mockResolvedValueOnce(true);

    const res = await updateCandidateAction("c1", valid);

    expect(res).toEqual({ success: true });
    expect(h.updateCand).toHaveBeenCalledWith("org-a", "c1", expect.objectContaining({ name: "Ada" }));
    expect(h.setColl).toHaveBeenCalledWith(
      "org-a",
      "c1",
      expect.objectContaining({ experiences: [expect.objectContaining({ title: "Engineer" })] }),
    );
  });

  it("rejects invalid input without touching the repo", async () => {
    const res = await updateCandidateAction("c1", {
      scalars: {},
      collections: {
        experiences: [{ title: "" }],
        education: [],
        skillGroups: [],
        projects: [],
        externalSources: [],
      },
    });
    expect(res.success).toBe(false);
    expect(h.updateCand).not.toHaveBeenCalled();
  });

  it("returns not-found when the candidate is not in the org", async () => {
    h.updateCand.mockResolvedValueOnce(null);
    const res = await updateCandidateAction("c1", valid);
    expect(res).toEqual({ success: false, error: "Candidate not found." });
  });
});
