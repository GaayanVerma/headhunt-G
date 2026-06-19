import { fileURLToPath } from "node:url";
import {
  ExecuteStatementCommand,
  RDSDataClient,
} from "@aws-sdk/client-rds-data";
import { hashPassword } from "better-auth/crypto";

/**
 * Dev seed for the HeadHunt data layer: 2 roles, 6 candidates, and 12
 * evaluations (every candidate scored against every role) with varied scores so
 * the ranked-candidates query can be exercised without calling a real LLM.
 *
 * Idempotent: seeded roles are tagged "(seed)" and the script no-ops if they
 * already exist. Refuses to run when NODE_ENV=production.
 *
 * Run with env loaded:  node --env-file=.env.local lib/db/seed.mjs
 */

// The development tenant every seeded row belongs to (matches migration 0002).
const DEV_ORG_ID = "00000000-0000-4000-8000-000000000001";

// A reproducible dev login that owns the dev org's sample data. Password is hashed
// with Better Auth's own hasher so the account is loginnable. Dev-only credentials.
const DEV_USER = {
  id: "dev_user_headhunt_0000000000001",
  name: "Test Recruiter",
  email: "test@headhunt.dev",
  password: "HeadHunt-test-2026",
};

export const SEED_ROLE_TITLES = [
  "Senior Backend Engineer (seed)",
  "Frontend Engineer (seed)",
];

const ROLES = [
  {
    title: SEED_ROLE_TITLES[0],
    rawJd:
      "We're hiring a Senior Backend Engineer to own our payments platform. " +
      "You'll design distributed services in Go, run them on AWS, and mentor a small team.",
    requirements: {
      title: "Senior Backend Engineer",
      seniority: "senior",
      mustHaveSkills: ["Go", "PostgreSQL", "AWS", "distributed systems"],
      niceToHaveSkills: ["Kafka", "Terraform"],
      minYearsExperience: 6,
      domains: ["fintech", "payments"],
      responsibilities: ["Design services", "Mentor engineers", "Own reliability"],
      location: "Remote (US)",
    },
  },
  {
    title: SEED_ROLE_TITLES[1],
    rawJd:
      "Frontend Engineer to build our recruiter dashboard in React and TypeScript. " +
      "Strong eye for design systems, accessibility, and performance.",
    requirements: {
      title: "Frontend Engineer",
      seniority: "mid",
      mustHaveSkills: ["React", "TypeScript", "CSS", "accessibility"],
      niceToHaveSkills: ["Next.js", "design systems"],
      minYearsExperience: 3,
      domains: ["SaaS", "B2B"],
      responsibilities: ["Build UI", "Own component library", "Improve CWV"],
      location: "Hybrid (NYC)",
    },
  },
];

const CANDIDATES = [
  {
    name: "Ada Okonkwo",
    headline: "Staff Engineer · Payments",
    skills: ["Go", "PostgreSQL", "AWS", "Kafka", "distributed systems"],
  },
  {
    name: "Bruno Reyes",
    headline: "Senior Frontend Engineer",
    skills: ["React", "TypeScript", "Next.js", "CSS", "accessibility"],
  },
  {
    name: "Chen Wei",
    headline: "Backend Engineer · SaaS",
    skills: ["Java", "Spring", "MySQL", "AWS"],
  },
  {
    name: "Dara Singh",
    headline: "Full-stack Engineer",
    skills: ["React", "Node.js", "TypeScript", "PostgreSQL"],
  },
  {
    name: "Elif Yılmaz",
    headline: "Platform Engineer · Fintech",
    skills: ["Go", "Terraform", "Kubernetes", "PostgreSQL", "payments"],
  },
  {
    name: "Farid Haddad",
    headline: "Junior Developer",
    skills: ["JavaScript", "HTML", "CSS"],
  },
];

export const SEED_CANDIDATE_NAMES = CANDIDATES.map((candidate) => candidate.name);

// One score per (role, candidate) pair, chosen to give a clear, varied ranking.
const SCORES = [
  [92, 71, 64, 76, 88, 41], // Senior Backend Engineer
  [58, 90, 55, 81, 67, 73], // Frontend Engineer
];

function recommendationFor(score) {
  if (score >= 85) return "strong_match";
  if (score >= 70) return "possible_match";
  if (score >= 50) return "weak_match";
  return "not_a_match";
}

function dimensionScoresFor(score) {
  const clamp = (n) => Math.max(0, Math.min(100, n));
  return {
    skills: clamp(score + 3),
    experience: clamp(score - 2),
    seniority: clamp(score),
    domain: clamp(score - 5),
    education: clamp(score + 1),
  };
}

function buildExecutor() {
  const region = process.env.AWS_REGION ?? "us-east-1";
  const database = process.env.AURORA_DATABASE ?? "headhunt";
  const resourceArn = process.env.AURORA_CLUSTER_ARN;
  const secretArn = process.env.AURORA_SECRET_ARN;
  if (!resourceArn || !secretArn) {
    throw new Error(
      "AURORA_CLUSTER_ARN and AURORA_SECRET_ARN must be set — run with `node --env-file=.env.local lib/db/seed.mjs`",
    );
  }
  const client = new RDSDataClient({ region });
  return (sql, parameters = []) =>
    client.send(
      new ExecuteStatementCommand({
        resourceArn,
        secretArn,
        database,
        sql,
        parameters,
      }),
    );
}

const str = (name, value) => ({ name, value: { stringValue: value } });
const json = (name, value) => ({
  name,
  value: { stringValue: JSON.stringify(value) },
  typeHint: "JSON",
});
const uuid = (name, value) => ({
  name,
  value: { stringValue: value },
  typeHint: "UUID",
});
const int = (name, value) => ({ name, value: { longValue: value } });

/**
 * Create the reproducible dev login: a `user`, a credential `account` whose
 * password is hashed with Better Auth's own hasher (so it's loginnable), and an
 * owner `member` row tying it to the dev org. Idempotent on the email.
 */
async function ensureDevUser(exec) {
  const found = await exec(`SELECT id FROM "user" WHERE email = :e`, [
    str("e", DEV_USER.email),
  ]);
  if (found.records?.length) {
    console.log(`Dev user ${DEV_USER.email} already present.`);
    return;
  }
  const password = await hashPassword(DEV_USER.password);
  await exec(
    `INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
     VALUES (:id, :name, :email, true, now(), now()) ON CONFLICT (email) DO NOTHING`,
    [str("id", DEV_USER.id), str("name", DEV_USER.name), str("email", DEV_USER.email)],
  );
  await exec(
    `INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
     VALUES (:id, :accountId, 'credential', :userId, :password, now(), now())`,
    [
      str("id", `${DEV_USER.id}_credential`),
      str("accountId", DEV_USER.id),
      str("userId", DEV_USER.id),
      str("password", password),
    ],
  );
  await exec(
    `INSERT INTO "member" (id, organization_id, user_id, role, created_at)
     VALUES (:id, :orgId, :userId, 'owner', now())`,
    [str("id", `${DEV_USER.id}_member`), str("orgId", DEV_ORG_ID), str("userId", DEV_USER.id)],
  );
  console.log(
    `Seeded dev login ${DEV_USER.email} / ${DEV_USER.password} (owner of the dev org).`,
  );
}

/**
 * Seed the database. Returns the number of roles inserted (0 when the data was
 * already present). Exported so an integration test can assert idempotency.
 */
export async function seed(exec = buildExecutor()) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed in production.");
  }

  // Org + loginnable dev user first (idempotent), so the test login works even
  // when the sample data is already present.
  await exec(
    `INSERT INTO organization (id, name, slug, created_at)
     VALUES (:id, :name, :slug, now()) ON CONFLICT (id) DO NOTHING`,
    [str("id", DEV_ORG_ID), str("name", "Default Org"), str("slug", "default-org")],
  );
  await ensureDevUser(exec);

  const existing = await exec(
    `SELECT count(*) FROM roles WHERE title IN (:t0, :t1)`,
    [str("t0", SEED_ROLE_TITLES[0]), str("t1", SEED_ROLE_TITLES[1])],
  );
  const alreadySeeded = (existing.records?.[0]?.[0]?.longValue ?? 0) > 0;
  if (alreadySeeded) {
    console.log("Seed data already present — nothing to do.");
    return 0;
  }

  const candidateIds = [];
  for (const candidate of CANDIDATES) {
    const profile = {
      name: candidate.name,
      headline: candidate.headline,
      skills: candidate.skills,
      experiences: [],
      education: [],
    };
    const result = await exec(
      `INSERT INTO candidates (org_id, name, headline, raw_text, profile)
       VALUES (:orgId, :name, :headline, :rawText, :profile) RETURNING id`,
      [
        str("orgId", DEV_ORG_ID),
        str("name", candidate.name),
        str("headline", candidate.headline),
        str("rawText", `${candidate.name} — ${candidate.headline}. Skills: ${candidate.skills.join(", ")}.`),
        json("profile", profile),
      ],
    );
    candidateIds.push(result.records[0][0].stringValue);
  }

  let roleCount = 0;
  for (let r = 0; r < ROLES.length; r += 1) {
    const role = ROLES[r];
    const roleResult = await exec(
      `INSERT INTO roles (org_id, title, raw_jd, requirements)
       VALUES (:orgId, :title, :rawJd, :requirements) RETURNING id`,
      [
        str("orgId", DEV_ORG_ID),
        str("title", role.title),
        str("rawJd", role.rawJd),
        json("requirements", role.requirements),
      ],
    );
    const roleId = roleResult.records[0][0].stringValue;
    roleCount += 1;

    for (let c = 0; c < candidateIds.length; c += 1) {
      const score = SCORES[r][c];
      await exec(
        `INSERT INTO evaluations
           (org_id, role_id, candidate_id, overall_score, recommendation,
            dimension_scores, strengths, gaps, rationale, model)
         VALUES
           (:orgId, :roleId, :candidateId, :overallScore, :recommendation,
            :dimensionScores, :strengths, :gaps, :rationale, :model)`,
        [
          str("orgId", DEV_ORG_ID),
          uuid("roleId", roleId),
          uuid("candidateId", candidateIds[c]),
          int("overallScore", score),
          str("recommendation", recommendationFor(score)),
          json("dimensionScores", dimensionScoresFor(score)),
          json("strengths", [`Relevant skills for ${role.requirements.title}`]),
          json("gaps", score < 70 ? ["Limited overlap with must-have skills"] : []),
          str(
            "rationale",
            `Seeded evaluation: ${CANDIDATES[c].name} scored ${score} against ${role.title}.`,
          ),
          str("model", "seed/manual"),
        ],
      );
    }
  }

  console.log(
    `Seeded ${roleCount} roles, ${candidateIds.length} candidates, ${roleCount * candidateIds.length} evaluations.`,
  );
  return roleCount;
}

const invokedDirectly =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
