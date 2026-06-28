import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { organization } from "@/lib/db/schema";
import {
  createCandidate,
  findCandidateById,
  setCandidateCollections,
  updateCandidate,
} from "@/lib/repositories/candidate";
import { createRole, findRoleById, updateRole } from "@/lib/repositories/role";

// Hits the live dev DB only when configured; skips cleanly without it.
const skip = !process.env.AURORA_CLUSTER_ARN;
const TAG = `etest-${Date.now()}`;
const ORG = `${TAG}-org`;
const OTHER = `${TAG}-other`;

const emptyRequirements = {
  title: "Original",
  mustHaveSkills: [] as string[],
  niceToHaveSkills: [] as string[],
  domains: [] as string[],
  responsibilities: [] as string[],
};
const emptyProfile = {
  experiences: [],
  education: [],
  skillGroups: [],
  projects: [],
  externalSources: [],
};
const emptyCollections = {
  experiences: [],
  education: [],
  skillGroups: [],
  projects: [],
  externalSources: [],
};

describe.skipIf(skip)("admin edit paths (integration)", () => {
  beforeAll(async () => {
    await db.insert(organization).values([
      { id: ORG, name: TAG, slug: ORG, createdAt: new Date() },
      { id: OTHER, name: `${TAG}-o`, slug: OTHER, createdAt: new Date() },
    ]);
  });

  afterAll(async () => {
    await db.delete(organization).where(eq(organization.id, ORG));
    await db.delete(organization).where(eq(organization.id, OTHER));
  });

  it("updateRole persists scalar + text[] edits and is org-scoped", async () => {
    const role = await createRole(ORG, { rawJd: "jd", requirements: emptyRequirements });

    const updated = await updateRole(ORG, role.id, {
      title: "New Title",
      seniority: "staff",
      location: "Remote (US)",
      mustHaveSkills: ["Go", "Rust"],
    });
    expect(updated?.title).toBe("New Title");

    const fresh = await findRoleById(ORG, role.id);
    expect(fresh?.seniority).toBe("staff");
    expect(fresh?.mustHaveSkills).toEqual(["Go", "Rust"]);

    // Another org cannot edit this role.
    const cross = await updateRole(OTHER, role.id, { title: "Hijack", mustHaveSkills: [] });
    expect(cross).toBeNull();
    expect((await findRoleById(ORG, role.id))?.title).toBe("New Title");
  }, 30_000);

  it("updateCandidate + setCandidateCollections replace child rows in order, org-scoped", async () => {
    const { candidate } = await createCandidate(ORG, { rawText: "x", profile: emptyProfile });

    await updateCandidate(ORG, candidate.id, { name: "Edited Name", narrative: "summary" });

    const ok = await setCandidateCollections(ORG, candidate.id, {
      experiences: [
        { title: "Second", tagKind: "promotion", tagLabel: "Promotion" },
        { title: "First" },
      ],
      education: [],
      skillGroups: [{ label: "Languages", skills: ["Go", "Kotlin"] }],
      projects: [],
      externalSources: [],
    });
    expect(ok).toBe(true);

    const detail = await findCandidateById(ORG, candidate.id);
    expect(detail?.candidate.name).toBe("Edited Name");
    expect(detail?.experiences.map((e) => e.title)).toEqual(["Second", "First"]); // sort_order preserved
    expect(detail?.experiences[0]?.tagKind).toBe("promotion");
    expect(detail?.skillGroups[0]?.skills).toEqual(["Go", "Kotlin"]);

    // Re-save replaces everything (old rows gone).
    await setCandidateCollections(ORG, candidate.id, emptyCollections);
    const after = await findCandidateById(ORG, candidate.id);
    expect(after?.experiences).toHaveLength(0);
    expect(after?.skillGroups).toHaveLength(0);

    // Another org cannot replace this candidate's collections.
    const cross = await setCandidateCollections(OTHER, candidate.id, emptyCollections);
    expect(cross).toBe(false);
  }, 30_000);
});
