import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";

/**
 * Better Auth — owns users, sessions, and (via the organization plugin)
 * orgs/members/invitations, all in Aurora through the Drizzle adapter. The RDS
 * Data API has no pooled connection and the adapter runs without transactions
 * (Better Auth executes operations sequentially when `transaction` is false).
 */
export const auth = betterAuth({
  baseURL: env.AUTH_URL,
  secret: env.AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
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
  plugins: [organization(), nextCookies()],
});
