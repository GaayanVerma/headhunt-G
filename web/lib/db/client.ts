import { RDSDataClient } from "@aws-sdk/client-rds-data";
import { drizzle } from "drizzle-orm/aws-data-api/pg";
import { awsCredentials } from "@/lib/aws-credentials";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Drizzle client backed by the Aurora RDS Data API. The Data API speaks HTTPS +
 * IAM, so there is no connection pool to manage — safe to import per request in
 * serverless functions (Vercel). On Vercel, credentials come from the OIDC role.
 */
const rdsClient = new RDSDataClient({
  region: env.AWS_REGION,
  credentials: awsCredentials(),
});

export const db = drizzle(rdsClient, {
  database: env.AURORA_DATABASE,
  resourceArn: env.AURORA_CLUSTER_ARN,
  secretArn: env.AURORA_SECRET_ARN,
  schema,
});

export type DB = typeof db;
