import { defineConfig } from "drizzle-kit";

/**
 * drizzle-kit talks to Aurora through the RDS Data API (no direct DB
 * connection). The cluster/secret ARNs come from the environment — set them
 * inline or via .env.local when running `drizzle-kit generate|migrate`.
 * Region is read from AWS_REGION by the AWS SDK.
 */
export default defineConfig({
  dialect: "postgresql",
  driver: "aws-data-api",
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dbCredentials: {
    database: process.env.AURORA_DATABASE ?? "headhunt",
    resourceArn: process.env.AURORA_CLUSTER_ARN ?? "",
    secretArn: process.env.AURORA_SECRET_ARN ?? "",
  },
});
