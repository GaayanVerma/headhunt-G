import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ExecuteStatementCommand,
  RDSDataClient,
} from "@aws-sdk/client-rds-data";

/**
 * Custom migration runner for Aurora + RDS Data API.
 *
 * `drizzle-kit migrate` exits 1 with no useful error over the `aws-data-api`
 * driver and creates no tables, so we apply Drizzle-generated migrations
 * ourselves: read the journal, skip already-applied migrations by hash, split
 * each `.sql` file on Drizzle's `--> statement-breakpoint` marker, execute every
 * statement over the Data API, then record the migration in
 * `drizzle.__drizzle_migrations` so the bookkeeping matches drizzle-kit's own.
 *
 * Run with env loaded:  node --env-file=.env.local lib/db/migrate.mjs
 */

const STATEMENT_BREAKPOINT = "--> statement-breakpoint";
const MIGRATIONS_SCHEMA = "drizzle";
const MIGRATIONS_TABLE = "__drizzle_migrations";
const MIGRATIONS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "migrations",
);
const COLD_START_SIGNALS = [
  "Communications link failure",
  "timeout",
  "Database resumed",
  "DatabaseResumingException",
];

/**
 * Split a Drizzle-generated migration into individual SQL statements on the
 * `--> statement-breakpoint` markers it emits. Pure and side-effect free so it
 * can be unit-tested without a database.
 * @param {string} sql
 * @returns {string[]}
 */
export function splitStatements(sql) {
  return sql
    .split(STATEMENT_BREAKPOINT)
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0);
}

/**
 * SHA-256 (hex) of a migration file's raw contents — the exact value drizzle-kit
 * records, so an already-applied migration is detected and skipped.
 * @param {string} content
 * @returns {string}
 */
export function hashMigration(content) {
  return createHash("sha256").update(content).digest("hex");
}

/**
 * Retry transient scale-to-zero cold-start failures. A paused cluster can take
 * 15–30 s to resume, so back off aggressively before giving up.
 */
async function withColdStartRetry(fn, retries = 5, delayMs = 2000) {
  try {
    return await fn();
  } catch (err) {
    const name = err && typeof err === "object" && "name" in err ? String(err.name) : "";
    const message = err instanceof Error ? err.message : String(err);
    const isColdStart =
      name === "DatabaseResumingException" ||
      COLD_START_SIGNALS.some((signal) => message.includes(signal));
    if (retries > 0 && isColdStart) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return withColdStartRetry(fn, retries - 1, delayMs * 2);
    }
    throw err;
  }
}

function buildExecutor() {
  const region = process.env.AWS_REGION ?? "us-east-1";
  const database = process.env.AURORA_DATABASE ?? "headhunt";
  const resourceArn = process.env.AURORA_CLUSTER_ARN;
  const secretArn = process.env.AURORA_SECRET_ARN;
  if (!resourceArn || !secretArn) {
    throw new Error(
      "AURORA_CLUSTER_ARN and AURORA_SECRET_ARN must be set — run with `node --env-file=.env.local lib/db/migrate.mjs`",
    );
  }
  const client = new RDSDataClient({ region });
  return (sql, parameters = []) =>
    withColdStartRetry(() =>
      client.send(
        new ExecuteStatementCommand({
          resourceArn,
          secretArn,
          database,
          sql,
          parameters,
        }),
      ),
    );
}

async function main() {
  const exec = buildExecutor();

  // Bookkeeping table — same shape drizzle-kit uses; both idempotent.
  await exec(`CREATE SCHEMA IF NOT EXISTS ${MIGRATIONS_SCHEMA}`);
  await exec(
    `CREATE TABLE IF NOT EXISTS ${MIGRATIONS_SCHEMA}.${MIGRATIONS_TABLE} (` +
      `id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)`,
  );

  const appliedResult = await exec(
    `SELECT hash FROM ${MIGRATIONS_SCHEMA}.${MIGRATIONS_TABLE}`,
  );
  const appliedHashes = new Set(
    (appliedResult.records ?? [])
      .map((row) => row[0]?.stringValue)
      .filter(Boolean),
  );

  const journal = JSON.parse(
    readFileSync(join(MIGRATIONS_DIR, "meta", "_journal.json"), "utf-8"),
  );
  const entries = [...journal.entries].sort((a, b) => a.idx - b.idx);

  let appliedCount = 0;
  for (const entry of entries) {
    const content = readFileSync(
      join(MIGRATIONS_DIR, `${entry.tag}.sql`),
      "utf-8",
    );
    const hash = hashMigration(content);
    if (appliedHashes.has(hash)) {
      console.log(`✓ ${entry.tag} (already applied)`);
      continue;
    }

    const statements = splitStatements(content);
    for (const statement of statements) {
      await exec(statement);
    }
    await exec(
      `INSERT INTO ${MIGRATIONS_SCHEMA}.${MIGRATIONS_TABLE} (hash, created_at) VALUES (:hash, :createdAt)`,
      [
        { name: "hash", value: { stringValue: hash } },
        { name: "createdAt", value: { longValue: entry.when } },
      ],
    );
    appliedCount += 1;
    console.log(`→ applied ${entry.tag} (${statements.length} statements)`);
  }

  console.log(
    appliedCount === 0
      ? "No pending migrations."
      : `Applied ${appliedCount} migration(s).`,
  );
}

// Only run when invoked directly (node lib/db/migrate.mjs), not when imported by
// tests for the pure helpers above.
const invokedDirectly =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
