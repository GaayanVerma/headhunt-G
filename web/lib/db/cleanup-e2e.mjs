import { ExecuteStatementCommand, RDSDataClient } from "@aws-sdk/client-rds-data";

/**
 * Removes throwaway artifacts left by the headless auth E2E (sign-up users and
 * the "E2E Org" organization). Cascades clear their sessions/accounts/members.
 *
 * Run with env loaded:  node --env-file=.env.local lib/db/cleanup-e2e.mjs
 */
const region = process.env.AWS_REGION ?? "us-east-1";
const database = process.env.AURORA_DATABASE ?? "headhunt";
const resourceArn = process.env.AURORA_CLUSTER_ARN;
const secretArn = process.env.AURORA_SECRET_ARN;

if (!resourceArn || !secretArn) {
  console.error("Missing AURORA_CLUSTER_ARN / AURORA_SECRET_ARN.");
  process.exit(1);
}

const client = new RDSDataClient({ region });

async function run(sql) {
  const out = await client.send(
    new ExecuteStatementCommand({ resourceArn, secretArn, database, sql }),
  );
  return out.numberOfRecordsUpdated ?? 0;
}

// All smoke-test users use @example.com (a reserved test domain).
const users = await run(`DELETE FROM "user" WHERE email LIKE '%@example.com'`);
const orgs = await run(`DELETE FROM "organization" WHERE name = 'E2E Org'`);
console.log(`Cleaned up ${users} E2E user(s) and ${orgs} E2E org(s).`);
