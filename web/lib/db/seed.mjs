import { fileURLToPath } from "node:url";
import {
  ExecuteStatementCommand,
  RDSDataClient,
} from "@aws-sdk/client-rds-data";
import { hashPassword } from "better-auth/crypto";

/**
 * Dev seed for the HeadHunt relational data layer: 2 roles, 4 candidates (one
 * fully detailed — Neha Kapoor, matching the Figma profile), and an evaluation
 * per (role, candidate) with the four startup-readiness dimensions, so every
 * screen renders with real data without calling an LLM.
 *
 * Idempotent: seeded roles are tagged "(seed)" and the script no-ops if they
 * already exist. Refuses to run when NODE_ENV=production.
 *
 * Run with env loaded:  node --env-file=.env.local lib/db/seed.mjs
 */

const DEV_ORG_ID = "00000000-0000-4000-8000-000000000001";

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
    seniority: "senior",
    minYearsExperience: 6,
    location: "Remote (US)",
    mustHaveSkills: ["Go", "PostgreSQL", "AWS", "distributed systems"],
    niceToHaveSkills: ["Kafka", "Terraform"],
    domains: ["fintech", "payments"],
    responsibilities: ["Design services", "Mentor engineers", "Own reliability"],
  },
  {
    title: SEED_ROLE_TITLES[1],
    rawJd:
      "Frontend Engineer to build our recruiter dashboard in React and TypeScript. " +
      "Strong eye for design systems, accessibility, and performance.",
    seniority: "mid",
    minYearsExperience: 3,
    location: "Hybrid (NYC)",
    mustHaveSkills: ["React", "TypeScript", "CSS", "accessibility"],
    niceToHaveSkills: ["Next.js", "design systems"],
    domains: ["SaaS", "B2B"],
    responsibilities: ["Build UI", "Own component library", "Improve CWV"],
  },
];

// dimension → offset from the evaluation's overall score (mirrors the Figma spread).
const DIM_OFFSETS = { ownership: 3, ambition: -9, execution: -2, learnability: 7 };
const clampScore = (n) => Math.max(0, Math.min(100, Math.round(n)));

const CANDIDATES = [
  {
    name: "Neha Kapoor",
    headline: "Senior Backend Engineer · CRED",
    location: "Bengaluru, India",
    totalYearsExperience: 5.67,
    narrative:
      "Platform-focused backend engineer with nearly six years across large tech and high-growth consumer startups. Neha has specialized in reliability and developer platforms, driving large infrastructure migrations and building tooling that improves how entire engineering orgs ship. She shows strong systems judgement and a bias for leverage — solving problems once, for everyone. Her trajectory from a public company into successively faster-paced startups indicates comfort with ambiguity and a desire for ownership.",
    resumeFilename: "Neha_Kapoor_Resume.pdf",
    experiences: [
      { title: "B.E ISE", company: "BITS Pilani", startDate: "2015", endDate: "2019", context: "Education" },
      { title: "Software Engineer", company: "Walmart Labs", startDate: "2019", endDate: "2021", context: "Public" },
      {
        title: "SDE-2", company: "Swiggy", startDate: "2021", endDate: "2023", context: "Growth",
        tagKind: "transition", tagLabel: "Stage transition", note: "Into high-growth consumer",
      },
      {
        title: "Senior Backend Engineer", company: "CRED", startDate: "2023", endDate: "Now", context: "Series F",
        tagKind: "promotion", tagLabel: "Promotion", note: "Platform & reliability",
      },
    ],
    education: [{ school: "BITS Pilani", degree: "B.E", field: "Information Science", year: "2019" }],
    skillGroups: [
      { label: "Programming Languages", skills: ["Java", "Kotlin", "Go", "Python"] },
      { label: "Frameworks", skills: ["Spring Boot", "Micronaut", "gRPC"] },
      { label: "Platforms", skills: ["Kubernetes", "AWS", "Kafka", "Cassandra", "Prometheus"] },
      { label: "Functional", skills: ["Platform Engineering", "SRE", "Capacity Planning"] },
      { label: "Domain Expertise", skills: ["Reliability", "Developer Platforms"] },
    ],
    projects: [
      {
        name: "Zero-downtime Migration Framework", kind: "Internal",
        summary: "Drove the migration of 60+ microservices to a new service mesh with zero customer-facing downtime.",
        tech: ["Kubernetes", "Istio", "Go"],
      },
      {
        name: "k8s-cost-insights", kind: "GitHub",
        summary: "Open-source tool surfacing per-team Kubernetes cost data. Adopted internally and shared back with the community.",
        tech: ["Go", "Prometheus"], href: "https://github.com/nehakapoor/k8s-cost-insights",
      },
    ],
    externalSources: [
      { category: "GitHub", label: "github.com/nehakapoor", href: "https://github.com/nehakapoor", subtitle: "k8s-cost-insights" },
      { category: "Medium", label: "Migrating 60 services with zero downtime", href: "https://medium.com/@nehakapoor/zero-downtime" },
      { category: "Research", label: "Talk: SRE at scale (KubeCon)", href: "https://www.youtube.com/watch?v=example", subtitle: "Conference talk" },
      { category: "LinkedIn", label: "linkedin.com/in/nehakapoor", href: "https://www.linkedin.com/in/nehakapoor" },
    ],
    readiness: {
      ownership: { summary: "Drives org-wide initiatives and builds reusable tooling rather than point fixes.", evidence: ["Led zero-downtime service-mesh migration across 60+ services", "Built k8s-cost-insights and open-sourced it", "Owns platform on-call and reliability SLOs"] },
      ambition: { summary: "Clear progression into higher-growth environments, though moves have been measured.", evidence: ["Public → Growth → late-stage startup", "Sought platform ownership over feature work"] },
      execution: { summary: "Steady scope growth with one promotion and expanding platform responsibility.", evidence: ["SDE-2 → Senior at CRED", "Scope grew from services to whole platform"] },
      learnability: { summary: "Comfortable across languages and infra paradigms; quick to adopt new platform tech.", evidence: ["Java → Kotlin → Go", "Adopted service mesh & eBPF tooling", "Self-taught SRE practices"] },
    },
  },
  {
    name: "Ada Okonkwo",
    headline: "Staff Engineer · Payments",
    location: "Lagos, Nigeria",
    totalYearsExperience: 9,
    narrative: "Payments-focused backend engineer who has scaled distributed transaction systems at two African fintechs, with a track record of owning reliability and mentoring teams.",
    experiences: [
      { title: "Senior Backend Engineer", company: "Interswitch", startDate: "2016", endDate: "2021", context: "Public" },
      { title: "Staff Engineer", company: "Paystack", startDate: "2021", endDate: "Now", context: "Series C", tagKind: "promotion", tagLabel: "Promotion", note: "Owns the ledger platform" },
    ],
    education: [{ school: "University of Lagos", degree: "B.Sc", field: "Computer Science", year: "2014" }],
    skillGroups: [
      { label: "Programming Languages", skills: ["Go", "Java"] },
      { label: "Platforms", skills: ["AWS", "Kafka", "PostgreSQL"] },
      { label: "Domain Expertise", skills: ["Distributed systems", "Payments"] },
    ],
    readiness: {
      ownership: { summary: "Owns a core ledger platform end-to-end.", evidence: ["Promoted to Staff with platform ownership"] },
      ambition: { summary: "Long tenure with steady scope growth.", evidence: ["Senior → Staff at a high-growth fintech"] },
      execution: { summary: "Scaled transaction systems across two fintechs.", evidence: ["Owns reliability for the payments ledger"] },
      learnability: { summary: "Comfortable across Go and the JVM.", evidence: ["Java → Go transition"] },
    },
  },
  {
    name: "Bruno Reyes",
    headline: "Senior Frontend Engineer",
    location: "Lisbon, Portugal",
    totalYearsExperience: 7,
    narrative: "Design-systems-minded frontend engineer focused on accessible, performant React applications for B2B SaaS.",
    experiences: [
      { title: "Frontend Engineer", company: "Unbabel", startDate: "2018", endDate: "2022", context: "Series C" },
      { title: "Senior Frontend Engineer", company: "Remote", startDate: "2022", endDate: "Now", context: "Series C", tagKind: "promotion", tagLabel: "Promotion", note: "Owns the design system" },
    ],
    education: [{ school: "Instituto Superior Técnico", degree: "M.Sc", field: "Software Engineering", year: "2017" }],
    skillGroups: [
      { label: "Programming Languages", skills: ["TypeScript", "JavaScript"] },
      { label: "Frameworks", skills: ["React", "Next.js"] },
      { label: "Functional", skills: ["Design Systems", "Accessibility", "Performance"] },
    ],
    readiness: {
      ownership: { summary: "Owns a cross-product design system.", evidence: ["Drove the shared component library"] },
      ambition: { summary: "Sought higher-leverage platform work.", evidence: ["Moved from feature to systems work"] },
      execution: { summary: "Ships accessible, performant UI consistently.", evidence: ["Improved Core Web Vitals across the app"] },
      learnability: { summary: "Adopts new framework patterns quickly.", evidence: ["Migrated to the App Router early"] },
    },
  },
  {
    name: "Dara Singh",
    headline: "Full-stack Engineer",
    location: "Toronto, Canada",
    totalYearsExperience: 4,
    narrative: "Versatile full-stack engineer comfortable across a TypeScript and PostgreSQL stack, shipping product end-to-end at early-stage startups.",
    experiences: [
      { title: "Software Engineer", company: "Wealthsimple", startDate: "2020", endDate: "2022", context: "Series E" },
      { title: "Full-stack Engineer", company: "Cohere", startDate: "2022", endDate: "Now", context: "Series C", tagKind: "transition", tagLabel: "Stage transition", note: "Into applied AI" },
    ],
    education: [{ school: "University of Waterloo", degree: "B.A.Sc", field: "Computer Engineering", year: "2020" }],
    skillGroups: [
      { label: "Programming Languages", skills: ["TypeScript", "Python"] },
      { label: "Frameworks", skills: ["React", "Node.js"] },
      { label: "Platforms", skills: ["PostgreSQL", "GCP"] },
    ],
    readiness: {
      ownership: { summary: "Ships features end-to-end with little oversight.", evidence: ["Owned a full product surface at Cohere"] },
      ambition: { summary: "Moved toward a faster, applied-AI environment.", evidence: ["Series E → Series C move"] },
      execution: { summary: "Reliable full-stack delivery.", evidence: ["Ships across frontend and backend"] },
      learnability: { summary: "Picks up new domains fast.", evidence: ["Ramped into LLM tooling quickly"] },
    },
  },
];

export const SEED_CANDIDATE_NAMES = CANDIDATES.map((c) => c.name);

// overall score per (role, candidate).
const SCORES = [
  [73, 88, 52, 64], // Senior Backend Engineer
  [49, 55, 90, 78], // Frontend Engineer
];

function recommendationFor(score) {
  if (score >= 85) return "strong_match";
  if (score >= 70) return "possible_match";
  if (score >= 50) return "weak_match";
  return "not_a_match";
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
      new ExecuteStatementCommand({ resourceArn, secretArn, database, sql, parameters }),
    );
}

const str = (name, value) => ({ name, value: { stringValue: value } });
const uuid = (name, value) => ({ name, value: { stringValue: value }, typeHint: "UUID" });
const int = (name, value) => ({ name, value: { longValue: value } });
const real = (name, value) => ({ name, value: { doubleValue: value } });
const opt = (name, value) =>
  value == null ? { name, value: { isNull: true } } : str(name, value);

// The Data API rejects array *parameters*, so pass a Postgres array literal and
// cast it with `:name::text[]` in the SQL.
function pgArray(values) {
  if (!values || values.length === 0) return "{}";
  return `{${values
    .map((v) => `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)
    .join(",")}}`;
}
const arr = (name, values) => str(name, pgArray(values));

async function ensureDevUser(exec) {
  const found = await exec(`SELECT id FROM "user" WHERE email = :e`, [str("e", DEV_USER.email)]);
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
    [str("id", `${DEV_USER.id}_credential`), str("accountId", DEV_USER.id), str("userId", DEV_USER.id), str("password", password)],
  );
  await exec(
    `INSERT INTO "member" (id, organization_id, user_id, role, created_at)
     VALUES (:id, :orgId, :userId, 'owner', now())`,
    [str("id", `${DEV_USER.id}_member`), str("orgId", DEV_ORG_ID), str("userId", DEV_USER.id)],
  );
  console.log(`Seeded dev login ${DEV_USER.email} / ${DEV_USER.password} (owner of the dev org).`);
}

async function insertCandidate(exec, c) {
  const res = await exec(
    `INSERT INTO candidates
       (org_id, name, headline, location, summary, narrative, photo_url, resume_filename, total_years_experience, raw_text)
     VALUES (:orgId, :name, :headline, :location, :summary, :narrative, NULL, :resume, :tot, :rawText)
     RETURNING id`,
    [
      str("orgId", DEV_ORG_ID),
      str("name", c.name),
      str("headline", c.headline),
      opt("location", c.location),
      opt("summary", c.summary ?? c.narrative ?? null),
      opt("narrative", c.narrative),
      opt("resume", c.resumeFilename),
      real("tot", c.totalYearsExperience ?? 0),
      str("rawText", `${c.name} — ${c.headline}.`),
    ],
  );
  const id = res.records[0][0].stringValue;

  for (let i = 0; i < (c.experiences ?? []).length; i += 1) {
    const e = c.experiences[i];
    await exec(
      `INSERT INTO candidate_experiences
         (candidate_id, sort_order, title, company, start_date, end_date, description, context, tag_kind, tag_label, note)
       VALUES (:cid, :so, :title, :company, :start, :end, :desc, :ctx, :tk, :tl, :note)`,
      [
        uuid("cid", id), int("so", i), str("title", e.title), opt("company", e.company),
        opt("start", e.startDate), opt("end", e.endDate), opt("desc", e.description),
        opt("ctx", e.context), opt("tk", e.tagKind), opt("tl", e.tagLabel), opt("note", e.note),
      ],
    );
  }
  for (let i = 0; i < (c.education ?? []).length; i += 1) {
    const ed = c.education[i];
    await exec(
      `INSERT INTO candidate_education (candidate_id, sort_order, school, degree, field, year)
       VALUES (:cid, :so, :school, :degree, :field, :year)`,
      [uuid("cid", id), int("so", i), str("school", ed.school), opt("degree", ed.degree), opt("field", ed.field), opt("year", ed.year)],
    );
  }
  for (let i = 0; i < (c.skillGroups ?? []).length; i += 1) {
    const g = c.skillGroups[i];
    await exec(
      `INSERT INTO candidate_skill_groups (candidate_id, sort_order, label, skills)
       VALUES (:cid, :so, :label, :skills::text[])`,
      [uuid("cid", id), int("so", i), str("label", g.label), arr("skills", g.skills)],
    );
  }
  for (let i = 0; i < (c.projects ?? []).length; i += 1) {
    const p = c.projects[i];
    await exec(
      `INSERT INTO candidate_projects (candidate_id, sort_order, name, kind, summary, tech, href)
       VALUES (:cid, :so, :name, :kind, :summary, :tech::text[], :href)`,
      [uuid("cid", id), int("so", i), str("name", p.name), opt("kind", p.kind), str("summary", p.summary), arr("tech", p.tech), opt("href", p.href)],
    );
  }
  for (let i = 0; i < (c.externalSources ?? []).length; i += 1) {
    const s = c.externalSources[i];
    await exec(
      `INSERT INTO candidate_external_sources (candidate_id, sort_order, category, label, href, subtitle)
       VALUES (:cid, :so, :cat, :label, :href, :sub)`,
      [uuid("cid", id), int("so", i), str("cat", s.category), str("label", s.label), str("href", s.href), opt("sub", s.subtitle)],
    );
  }
  return id;
}

export async function seed(exec = buildExecutor()) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed in production.");
  }

  await exec(
    `INSERT INTO organization (id, name, slug, created_at)
     VALUES (:id, :name, :slug, now()) ON CONFLICT (id) DO NOTHING`,
    [str("id", DEV_ORG_ID), str("name", "Default Org"), str("slug", "default-org")],
  );
  await ensureDevUser(exec);

  const existing = await exec(`SELECT count(*) FROM roles WHERE title IN (:t0, :t1)`, [
    str("t0", SEED_ROLE_TITLES[0]),
    str("t1", SEED_ROLE_TITLES[1]),
  ]);
  if ((existing.records?.[0]?.[0]?.longValue ?? 0) > 0) {
    console.log("Seed data already present — nothing to do.");
    return 0;
  }

  const candidateIds = [];
  for (const c of CANDIDATES) candidateIds.push(await insertCandidate(exec, c));

  let roleCount = 0;
  for (let r = 0; r < ROLES.length; r += 1) {
    const role = ROLES[r];
    const roleRes = await exec(
      `INSERT INTO roles
         (org_id, title, raw_jd, seniority, min_years_experience, location,
          must_have_skills, nice_to_have_skills, domains, responsibilities)
       VALUES (:orgId, :title, :rawJd, :sen, :minY, :loc,
          :must::text[], :nice::text[], :dom::text[], :resp::text[]) RETURNING id`,
      [
        str("orgId", DEV_ORG_ID), str("title", role.title), str("rawJd", role.rawJd),
        opt("sen", role.seniority), int("minY", role.minYearsExperience), opt("loc", role.location),
        arr("must", role.mustHaveSkills), arr("nice", role.niceToHaveSkills),
        arr("dom", role.domains), arr("resp", role.responsibilities),
      ],
    );
    const roleId = roleRes.records[0][0].stringValue;
    roleCount += 1;

    for (let ci = 0; ci < candidateIds.length; ci += 1) {
      const score = SCORES[r][ci];
      const evalRes = await exec(
        `INSERT INTO evaluations (org_id, role_id, candidate_id, overall_score, recommendation, model)
         VALUES (:orgId, :roleId, :candidateId, :score, :rec, 'seed/manual') RETURNING id`,
        [str("orgId", DEV_ORG_ID), uuid("roleId", roleId), uuid("candidateId", candidateIds[ci]), int("score", score), str("rec", recommendationFor(score))],
      );
      const evalId = evalRes.records[0][0].stringValue;
      const cand = CANDIDATES[ci];
      for (const dimension of ["ownership", "ambition", "execution", "learnability"]) {
        const dim = cand.readiness[dimension];
        await exec(
          `INSERT INTO evaluation_readiness (evaluation_id, dimension, score, summary, evidence)
           VALUES (:eid, :dim, :score, :summary, :evidence::text[])`,
          [
            uuid("eid", evalId), str("dim", dimension),
            int("score", clampScore(score + DIM_OFFSETS[dimension])),
            str("summary", dim.summary), arr("evidence", dim.evidence),
          ],
        );
      }
    }
  }

  console.log(
    `Seeded ${roleCount} roles, ${candidateIds.length} candidates, ${roleCount * candidateIds.length} evaluations (with readiness).`,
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
