import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { ac, memberRole, ownerRole } from "@/lib/auth/betterAuthRoles";
import { PlatformRole } from "@/lib/auth/permissions";
import { decideSignup, SIGNUP_DENIED_MESSAGE } from "@/lib/auth/signup-policy";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";
import {
  hasPendingFounderInvite,
  hasUnspentOrgGrant,
  markOrgCreated,
} from "@/lib/repositories/founderInvitation";
import { hasPendingMemberInvite } from "@/lib/repositories/organization";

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
/** Invite-only signup, enforced at the endpoint so client SDK, server call and raw POST are all covered. */
const signupGate = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/sign-up/email") return;

  const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase() : "";
  if (!email) return; // Let Better Auth's own body validation report this.

  const [memberInvitePending, founderInvitePending] = await Promise.all([
    hasPendingMemberInvite(email),
    hasPendingFounderInvite(email),
  ]);

  const grant = decideSignup({
    publicSignupEnabled: env.PUBLIC_SIGNUP_ENABLED,
    memberInvitePending,
    founderInvitePending,
  });
  if (!grant.allowed) {
    throw new APIError("FORBIDDEN", { message: SIGNUP_DENIED_MESSAGE });
  }
});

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
  hooks: { before: signupGate },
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
      // Without this any org-less signed-in user could mint an org at /onboarding and own it.
      allowUserToCreateOrganization: async (user) =>
        user.platformRole === PlatformRole.Poc || hasUnspentOrgGrant(user.id),
      organizationHooks: {
        // Stamping the org spends the grant, so it cannot yield a second one.
        afterCreateOrganization: async ({ organization: org, user }) => {
          await markOrgCreated(user.id, org.id);
        },
      },
    }),
    nextCookies(),
  ],
});
