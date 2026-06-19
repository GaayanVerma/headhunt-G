# HeadHunt — web

B2B multi-tenant recruiter SaaS. Paste a role, add candidates, and let Claude
score the match. Each organization's roles, candidates, and evaluations are fully
isolated from every other org.

## Stack

- **Next.js 16** (App Router, React 19, TypeScript strict) — deployed on Vercel
- **Better Auth** — email/password auth + the **organization plugin** for
  multi-tenancy (owns `user`/`session`/`account`/`organization`/`member`/`invitation`)
- **Aurora Serverless v2 (PostgreSQL)** over the **RDS Data API**, via Drizzle ORM
- **Amazon Bedrock** (Claude Sonnet) for candidate evaluation
- Token-based CSS design system (no Tailwind); editorial dark-luxury direction

## Environment

Set these in `.env.local` (validated at load in `lib/env.ts`):

| Var | Required | Purpose |
|---|---|---|
| `AWS_REGION` | default `us-east-1` | AWS region for Aurora + Bedrock |
| `AURORA_CLUSTER_ARN` | ✅ | Aurora cluster ARN (Data API) |
| `AURORA_SECRET_ARN` | ✅ | Secrets Manager ARN for DB creds |
| `AURORA_DATABASE` | default `headhunt` | Database name |
| `BEDROCK_MODEL_ID` | ✅ | Evaluation model (inference-profile ID, e.g. `us.anthropic.claude-sonnet-4-6`) |
| `BEDROCK_PRESCREEN_MODEL_ID` | optional | Cheaper model for a pre-screen pass |
| `AUTH_SECRET` | ✅ | Better Auth session-signing secret |
| `AUTH_URL` | optional | Base URL / trusted origin (e.g. `http://localhost:3000`) |

> Better Auth enforces a trusted-origin check on state-changing POSTs
> (sign-in, org create, invite). The browser `Origin` must match `AUTH_URL`.

## Develop

```bash
npm run dev          # dev server (http://localhost:3000)
npm run db:migrate   # apply migrations via the custom Data API runner
npm run db:seed      # seed the dev org + sample roles/candidates/evaluations
npm run build        # production build
npm test             # unit + integration (Vitest)
```

Integration tests that hit the live dev DB only run when `AURORA_CLUSTER_ARN` is
set in the environment:

```bash
node --env-file=.env.local ./node_modules/.bin/vitest run multitenancy
```

### Migrations

`drizzle-kit migrate` does **not** work over the RDS Data API. Generate SQL with
`npm run db:generate`, then apply with the custom runner (`npm run db:migrate`,
which splits on `--> statement-breakpoint` and records each migration's hash).
Hand-written migrations need a matching entry in `lib/db/migrations/meta/_journal.json`.

## Auth flow

1. **Sign up / sign in** at `/login` (email + password).
2. New users land org-less → `/onboarding` creates an organization and sets it
   active on the session (`session.activeOrganizationId`).
3. `getCurrentOrgId()` (`lib/auth/session.ts`) is the single tenancy seam: every
   page/route/repository derives `orgId` from the active org. It redirects to
   `/login` (no session) or `/onboarding` (no active org).
4. `proxy.ts` does the edge login gate (cookie presence) + nonce CSP; the
   active-org gate is server-side in `getCurrentOrgId()`.
5. Invite teammates at `/settings/members` → share the generated
   `/accept-invitation/[id]` link.
