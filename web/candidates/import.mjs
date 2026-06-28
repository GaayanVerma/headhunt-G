import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ExecuteStatementCommand, RDSDataClient } from "@aws-sdk/client-rds-data";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { hashPassword } from "better-auth/crypto";

/**
 * Generic candidate-import tool. Provisions a user + organization + role and
 * bulk-imports prepared candidate payloads (profile + child rows + a
 * pre-computed evaluation/readiness) straight into the DB — no LLM.
 *
 * Drop one folder per candidate next to this script, each containing a payload
 * JSON (`evaluation.json` or `candidate_profile_payload.json`) shaped like the
 * HeadHunt schema (a `candidates` object, the five `candidate_*` arrays, an
 * `evaluations` object, and `evaluation_readiness`), plus the résumé PDF.
 * Configure the target user/org/role in `import.config.json` (same dir).
 *
 * Run:   node --env-file=.env.local candidates/import.mjs
 * Env:   IMPORT_CONFIG=other.json   — use a different config file
 *        RESET_PASSWORD=1           — rotate the password if the user exists
 *
 * Idempotent: skips the user (by email), role (by org+title), and each
 * candidate (by org+name) when already present.
 */

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(readFileSync(join(SCRIPT_DIR, process.env.IMPORT_CONFIG ?? "import.config.json"), "utf8"));
const CANDIDATE_JSON = ["evaluation.json", "candidate_profile_payload.json"];

function requireField(value, label) {
  if (value == null || value === "") throw new Error(`Config is missing "${label}".`);
  return value;
}
const USER = { email: requireField(CONFIG.user?.email, "user.email"), name: requireField(CONFIG.user?.name, "user.name") };
const ORG_NAME = requireField(CONFIG.org?.name, "org.name");
const ROLE = CONFIG.role ?? {};
requireField(ROLE.title, "role.title");

// ---- RDS Data API plumbing (mirrors lib/db/seed.mjs) --------------------
function buildExecutor() {
  const resourceArn = process.env.AURORA_CLUSTER_ARN;
  const secretArn = process.env.AURORA_SECRET_ARN;
  if (!resourceArn || !secretArn) {
    throw new Error("AURORA_CLUSTER_ARN and AURORA_SECRET_ARN must be set — run with `node --env-file=.env.local`.");
  }
  const client = new RDSDataClient({ region: process.env.AWS_REGION ?? "us-east-1" });
  const database = process.env.AURORA_DATABASE ?? "headhunt";
  return (sql, parameters = []) =>
    client.send(new ExecuteStatementCommand({ resourceArn, secretArn, database, sql, parameters }));
}

const str = (name, value) => ({ name, value: { stringValue: value } });
const uuid = (name, value) => ({ name, value: { stringValue: value }, typeHint: "UUID" });
const int = (name, value) => ({ name, value: { longValue: value } });
const real = (name, value) => ({ name, value: { doubleValue: value } });
const opt = (name, value) => (value == null ? { name, value: { isNull: true } } : str(name, value));

function pgArray(values) {
  if (!values || values.length === 0) return "{}";
  return `{${values.map((v) => `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")}}`;
}
const arr = (name, values) => str(name, pgArray(values));

function slugify(value) {
  return (value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "org");
}

// ---- candidate folder loading -------------------------------------------
function loadCandidateFolders() {
  const out = [];
  for (const entry of readdirSync(SCRIPT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(SCRIPT_DIR, entry.name);
    const files = readdirSync(dir);
    const jsonName = CANDIDATE_JSON.find((n) => files.includes(n));
    if (!jsonName) continue; // skips folders without a candidate payload
    const payload = JSON.parse(readFileSync(join(dir, jsonName), "utf8"));
    const pdf = files.find((f) => f.toLowerCase().endsWith(".pdf"));
    out.push({ folder: entry.name, payload, pdfPath: pdf ? join(dir, pdf) : null });
  }
  return out.sort((a, b) => a.folder.localeCompare(b.folder));
}

// ---- S3 résumé upload (best-effort) -------------------------------------
function buildResumeUploader() {
  const bucket = process.env.RESUME_BUCKET;
  if (!bucket) return null;
  const s3 = new S3Client({ region: process.env.AWS_REGION ?? "us-east-1" });
  return async (orgId, candidateId, pdfPath) => {
    const key = `resumes/${orgId}/${candidateId}.pdf`;
    await s3.send(
      new PutObjectCommand({ Bucket: bucket, Key: key, Body: readFileSync(pdfPath), ContentType: "application/pdf" }),
    );
    return key;
  };
}

// ---- provisioning -------------------------------------------------------
async function ensureUserAndOrg(exec) {
  const found = await exec(`SELECT id FROM "user" WHERE email = :e`, [str("e", USER.email)]);
  if (found.records?.length) {
    const userId = found.records[0][0].stringValue;
    const mem = await exec(`SELECT organization_id FROM member WHERE user_id = :u LIMIT 1`, [str("u", userId)]);
    const orgId = mem.records?.[0]?.[0]?.stringValue;
    if (process.env.RESET_PASSWORD) {
      const password = randomBytes(9).toString("base64url");
      await exec(
        `UPDATE "account" SET password = :pw, updated_at = now() WHERE user_id = :u AND provider_id = 'credential'`,
        [str("pw", await hashPassword(password)), str("u", userId)],
      );
      console.log(`User ${USER.email} already present (org ${orgId}) — password reset.`);
      return { userId, orgId, password };
    }
    console.log(`User ${USER.email} already present (org ${orgId}) — password unchanged.`);
    return { userId, orgId, password: null };
  }

  const orgId = randomUUID();
  const slug = `${slugify(ORG_NAME)}-${randomBytes(3).toString("hex")}`;
  await exec(`INSERT INTO organization (id, name, slug, created_at) VALUES (:id, :name, :slug, now())`, [
    str("id", orgId), str("name", ORG_NAME), str("slug", slug),
  ]);

  const userId = randomUUID();
  const password = randomBytes(9).toString("base64url");
  await exec(
    `INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
     VALUES (:id, :name, :email, true, now(), now()) ON CONFLICT (email) DO NOTHING`,
    [str("id", userId), str("name", USER.name), str("email", USER.email)],
  );
  await exec(
    `INSERT INTO "account" (id, account_id, provider_id, user_id, password, created_at, updated_at)
     VALUES (:id, :accountId, 'credential', :userId, :password, now(), now())`,
    [str("id", randomUUID()), str("accountId", userId), str("userId", userId), str("password", await hashPassword(password))],
  );
  await exec(
    `INSERT INTO "member" (id, organization_id, user_id, role, created_at)
     VALUES (:id, :orgId, :userId, 'owner', now())`,
    [str("id", randomUUID()), str("orgId", orgId), str("userId", userId)],
  );
  console.log(`Created user ${USER.email} (owner of "${ORG_NAME}").`);
  return { userId, orgId, password };
}

async function ensureRole(exec, orgId) {
  const found = await exec(`SELECT id FROM roles WHERE org_id = :o AND title = :t LIMIT 1`, [str("o", orgId), str("t", ROLE.title)]);
  if (found.records?.length) {
    console.log(`Role "${ROLE.title}" already present.`);
    return found.records[0][0].stringValue;
  }
  const res = await exec(
    `INSERT INTO roles (org_id, title, raw_jd, seniority, min_years_experience, location,
        must_have_skills, nice_to_have_skills, domains, responsibilities)
     VALUES (:org, :title, :rawJd, :sen, :minY, :loc, :must::text[], :nice::text[], :dom::text[], :resp::text[])
     RETURNING id`,
    [
      str("org", orgId), str("title", ROLE.title), str("rawJd", ROLE.rawJd ?? ROLE.title),
      opt("sen", ROLE.seniority), ROLE.minYearsExperience == null ? { name: "minY", value: { isNull: true } } : int("minY", ROLE.minYearsExperience),
      opt("loc", ROLE.location),
      arr("must", ROLE.mustHaveSkills ?? []), arr("nice", ROLE.niceToHaveSkills ?? []),
      arr("dom", ROLE.domains ?? []), arr("resp", ROLE.responsibilities ?? []),
    ],
  );
  console.log(`Created role "${ROLE.title}".`);
  return res.records[0][0].stringValue;
}

async function importCandidate(exec, uploadResume, orgId, roleId, entry) {
  const c = entry.payload.candidates;
  const existing = await exec(`SELECT id FROM candidates WHERE org_id = :o AND name = :n LIMIT 1`, [str("o", orgId), str("n", c.name)]);
  if (existing.records?.length) {
    console.log(`  • ${c.name} already present — skipped.`);
    return "skipped";
  }

  const candRes = await exec(
    `INSERT INTO candidates
       (org_id, name, headline, location, summary, narrative, photo_url, resume_filename, total_years_experience, raw_text)
     VALUES (:org, :name, :headline, :loc, :summary, :narrative, NULL, :resume, :tot, :rawText)
     RETURNING id`,
    [
      str("org", orgId), str("name", c.name), opt("headline", c.headline), opt("loc", c.location),
      opt("summary", c.summary), opt("narrative", c.narrative), opt("resume", c.resume_filename),
      real("tot", c.total_years_experience ?? 0), str("rawText", c.raw_text ?? `${c.name}.`),
    ],
  );
  const cid = candRes.records[0][0].stringValue;

  for (const e of entry.payload.candidate_experiences ?? []) {
    await exec(
      `INSERT INTO candidate_experiences
         (candidate_id, sort_order, title, company, start_date, end_date, description, context, tag_kind, tag_label, note)
       VALUES (:cid, :so, :title, :company, :start, :end, :desc, :ctx, :tk, :tl, :note)`,
      [
        uuid("cid", cid), int("so", e.sort_order), str("title", e.title), opt("company", e.company),
        opt("start", e.start_date), opt("end", e.end_date), opt("desc", e.description),
        opt("ctx", e.context), opt("tk", e.tag_kind), opt("tl", e.tag_label), opt("note", e.note),
      ],
    );
  }
  for (const ed of entry.payload.candidate_education ?? []) {
    await exec(
      `INSERT INTO candidate_education (candidate_id, sort_order, school, degree, field, year)
       VALUES (:cid, :so, :school, :degree, :field, :year)`,
      [uuid("cid", cid), int("so", ed.sort_order), str("school", ed.school), opt("degree", ed.degree), opt("field", ed.field), opt("year", ed.year)],
    );
  }
  for (const g of entry.payload.candidate_skill_groups ?? []) {
    await exec(
      `INSERT INTO candidate_skill_groups (candidate_id, sort_order, label, skills) VALUES (:cid, :so, :label, :skills::text[])`,
      [uuid("cid", cid), int("so", g.sort_order), str("label", g.label), arr("skills", g.skills)],
    );
  }
  for (const p of entry.payload.candidate_projects ?? []) {
    await exec(
      `INSERT INTO candidate_projects (candidate_id, sort_order, name, kind, summary, tech, href)
       VALUES (:cid, :so, :name, :kind, :summary, :tech::text[], :href)`,
      [uuid("cid", cid), int("so", p.sort_order), str("name", p.name), opt("kind", p.kind), str("summary", p.summary), arr("tech", p.tech), opt("href", p.href)],
    );
  }
  for (const s of entry.payload.candidate_external_sources ?? []) {
    await exec(
      `INSERT INTO candidate_external_sources (candidate_id, sort_order, category, label, href, subtitle)
       VALUES (:cid, :so, :cat, :label, :href, :sub)`,
      [uuid("cid", cid), int("so", s.sort_order), str("cat", s.category), str("label", s.label), str("href", s.href), opt("sub", s.subtitle)],
    );
  }

  const ev = entry.payload.evaluations;
  if (ev) {
    const evalRes = await exec(
      `INSERT INTO evaluations (org_id, role_id, candidate_id, overall_score, recommendation, decision, model)
       VALUES (:org, :roleId, :cid, :score, :rec, :decision, :model) RETURNING id`,
      [
        str("org", orgId), uuid("roleId", roleId), uuid("cid", cid),
        int("score", ev.overall_score), str("rec", ev.recommendation), opt("decision", ev.decision),
        str("model", ev.model ?? "import"),
      ],
    );
    const evalId = evalRes.records[0][0].stringValue;
    for (const r of entry.payload.evaluation_readiness ?? []) {
      await exec(
        `INSERT INTO evaluation_readiness (evaluation_id, dimension, score, summary, evidence)
         VALUES (:eid, :dim, :score, :summary, :evidence::text[])`,
        [uuid("eid", evalId), str("dim", r.dimension), int("score", r.score), str("summary", r.summary), arr("evidence", r.evidence)],
      );
    }
  }

  if (uploadResume && entry.pdfPath) {
    try {
      const key = await uploadResume(orgId, cid, entry.pdfPath);
      await exec(`UPDATE candidates SET resume_key = :k WHERE id = :id`, [str("k", key), uuid("id", cid)]);
    } catch (err) {
      console.log(`    (résumé upload skipped for ${c.name}: ${err.message})`);
    }
  }

  console.log(`  • ${c.name}${ev ? ` — score ${ev.overall_score} (${ev.recommendation})` : ""}`);
  return "imported";
}

async function main() {
  const exec = buildExecutor();
  const uploadResume = buildResumeUploader();

  const { orgId, password } = await ensureUserAndOrg(exec);
  if (!orgId) throw new Error("No organization for the user — cannot continue.");
  const roleId = await ensureRole(exec, orgId);

  const folders = loadCandidateFolders();
  console.log(`Importing ${folders.length} candidates into "${ROLE.title}"…`);
  let imported = 0;
  for (const entry of folders) {
    if ((await importCandidate(exec, uploadResume, orgId, roleId, entry)) === "imported") imported += 1;
  }

  console.log("\n=== Done ===");
  console.log(`Org: ${ORG_NAME} (${orgId})`);
  console.log(`Role: ${ROLE.title} (${roleId})`);
  console.log(`Candidates imported: ${imported} (of ${folders.length})`);
  if (password) console.log(`\nLOGIN → ${USER.email} / ${password}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Import failed:", err);
    process.exit(1);
  });
