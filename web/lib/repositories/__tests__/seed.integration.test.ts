import { afterAll, beforeAll, describe, expect, it } from "vitest";

const skipIntegration = !process.env.AURORA_CLUSTER_ARN;

describe.skipIf(skipIntegration)("seed script (integration)", () => {
  let seedModule: typeof import("@/lib/db/seed.mjs");
  let dbModule: typeof import("@/lib/db/client");
  let schema: typeof import("@/lib/db/schema");
  let drizzle: typeof import("drizzle-orm");

  beforeAll(async () => {
    seedModule = await import("@/lib/db/seed.mjs");
    dbModule = await import("@/lib/db/client");
    schema = await import("@/lib/db/schema");
    drizzle = await import("drizzle-orm");
  });

  afterAll(async () => {
    // Roles cascade-delete their evaluations; candidates are removed by name.
    await dbModule.db
      .delete(schema.roles)
      .where(drizzle.inArray(schema.roles.title, seedModule.SEED_ROLE_TITLES));
    await dbModule.db
      .delete(schema.candidates)
      .where(
        drizzle.inArray(schema.candidates.name, seedModule.SEED_CANDIDATE_NAMES),
      );
  }, 20_000);

  it("seeds the expected rows and is idempotent on a second run", async () => {
    await seedModule.seed();

    const afterFirst = await dbModule.db
      .select()
      .from(schema.roles)
      .where(drizzle.inArray(schema.roles.title, seedModule.SEED_ROLE_TITLES));
    expect(afterFirst).toHaveLength(2);

    const secondRunInserted = await seedModule.seed();
    expect(secondRunInserted).toBe(0);

    const afterSecond = await dbModule.db
      .select()
      .from(schema.roles)
      .where(drizzle.inArray(schema.roles.title, seedModule.SEED_ROLE_TITLES));
    expect(afterSecond).toHaveLength(2);
  }, 30_000);
});
