import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { ac, memberRole, ownerRole } from "@/lib/auth/betterAuthRoles";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";

// Origins allowed for state-changing POSTs (sign-in, org create, invites).
// On Vercel the deployment URL is dynamic, so trust both the per-deploy URL and
// the stable production URL in addition to an explicitly configured AUTH_URL.
const vercelUrl = process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`;
const vercelProdUrl =
  process.env.VERCEL_PROJECT_PRODUCTION_URL &&
  `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
const trustedOrigins = [env.AUTH_URL, vercelProdUrl, vercelUrl].filter(
  (origin): origin is string => Boolean(origin),
);

/**
 * Better Auth — owns users, sessions, and (via the organization plugin)
 * orgs/members/invitations, all in Aurora through the Drizzle adapter. The RDS
 * Data API has no pooled connection and the adapter runs without transactions
 * (Better Auth executes operations sequentially when `transaction` is false).
 */
export const auth = betterAuth({
  baseURL: env.AUTH_URL ?? vercelProdUrl ?? vercelUrl,
  secret: env.AUTH_SECRET,
  trustedOrigins,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      platformRole: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // On sign-in, default the active organization to the user's first membership.
        before: async (session) => {
          const rows = await db
            .select({ organizationId: schema.member.organizationId })
            .from(schema.member)
            .where(eq(schema.member.userId, session.userId))
            .limit(1);
          return {
            data: { ...session, activeOrganizationId: rows[0]?.organizationId },
          };
        },
      },
    },
  },
  plugins: [
    organization({
      ac,
      roles: { owner: ownerRole, member: memberRole },
      creatorRole: "owner",
    }),
    nextCookies(),
  ],
});
