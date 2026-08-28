# HeadHunt — web

B2B multi-tenant recruiter SaaS. Paste a role, add candidates, and let Claude
score the match. Each organization's roles, candidates, and evaluations are fully
isolated from every other org.

## Stack

- **Next.js 16** (App Router, React 19, TypeScript strict) — deployed on Vercel
- **Better Auth** — email/password auth + the **organization plugin** for
  multi-tenancy (owns `user`/`session`/`account`/`organization`/`member`/`invitation`)
- **Aurora Serverless v2 (PostgreSQL)** over the **RDS Data API**, via Drizzle ORM
  (Vercel reaches AWS through **OIDC federation** — no long-lived keys)
- **Anthropic API** (Claude Sonnet 4.6) via the **Vercel AI SDK** (`ai` +
  `@ai-sdk/anthropic`) for role structuring, candidate normalization, and scoring
- Token-based CSS design system (no Tailwind); editorial dark-luxury direction

## Structure

`app/` is split into three route groups, each with its own layout/chrome:

- **`(marketing)/`** — public landing page at `/` (own header + footer). `/` is a
  public path in `proxy.ts`.
- **`(auth)/`** — centered logged-out shell for `/login`, `/onboarding`,
  `/accept-invitation/[id]`.
- **`(app)/`** — authenticated dashboard (sticky header + recruiter nav, gated on
  the session) for `/roles`, `/roles/[roleId]`, `/settings/organization/members`, etc.

The root `layout.tsx` only sets `<html>`, fonts, and the skip-link;
`export const dynamic = "force-dynamic"` cascades to every route so the
per-request nonce CSP in `proxy.ts` can inject matching script nonces (a static
page can't carry a per-request nonce, which would block all client JS).

## Environment

Set these in `.env.local` (validated at load in `lib/env.ts`):

| Var | Required | Purpose |
|---|---|---|
| `AWS_REGION` | default `us-east-1` | AWS region for Aurora (pin it on Vercel) |
| `AWS_ROLE_ARN` | optional | OIDC role to assume on Vercel; absent locally → default AWS chain |
| `AURORA_CLUSTER_ARN` | ✅ | Aurora cluster ARN (Data API) |
| `AURORA_SECRET_ARN` | ✅ | Secrets Manager ARN for DB creds |
| `AURORA_DATABASE` | default `headhunt` | Database name |
| `ANTHROPIC_API_KEY` | ✅ | Claude via `@ai-sdk/anthropic` |
| `ANTHROPIC_MODEL` | default `claude-sonnet-4-6` | Evaluation model |
| `ANTHROPIC_PRESCREEN_MODEL` | optional | Cheaper model (e.g. `claude-haiku-4-5`) for a pre-screen pass |
| `AUTH_SECRET` | ✅ | Better Auth session-signing secret |
| `AUTH_URL` | optional | Base URL / trusted origin; on Vercel it's derived from `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` |

> Better Auth enforces a trusted-origin check on state-changing POSTs (sign-in,
> org create, invite); `auth.ts` trusts `AUTH_URL` plus the Vercel deployment URLs.

## Develop

```bash
npm run dev          # dev server (http://localhost:3000)
npm run db:migrate   # apply migrations via the custom Data API runner
npm run db:seed      # dev org + sample data + a loginnable dev user (below)
npm run build        # production build
npm test             # unit + integration (Vitest)
npm run test:coverage # coverage gate (env-loaded; runs live integration tests)
```

Integration tests that hit the live dev DB only run when `AURORA_CLUSTER_ARN` is
set in the environment:

```bash
node --env-file=.env.local ./node_modules/.bin/vitest run multitenancy
```

### Dev login

`npm run db:seed` creates a reproducible login that owns the sample data (password
hashed with `better-auth/crypto`, so it's a real loginnable account — **dev only**):

```
test@headhunt.dev  /  HeadHunt-test-2026
```

### Migrations

`drizzle-kit migrate` does **not** work over the RDS Data API. Generate SQL with
`npm run db:generate`, then apply with the custom runner (`npm run db:migrate`,
which splits on `--> statement-breakpoint` and records each migration's hash).
Hand-written migrations need a matching entry in `lib/db/migrations/meta/_journal.json`.

## Auth flow

1. **Public landing** at `/` (`(marketing)`); "Sign in" → `/login`.
2. **Sign up / sign in** at `/login` (email + password). Logged-in users who hit
   `/login` are redirected to `/roles` by `proxy.ts`.
3. New users land org-less → `/onboarding` creates an organization and sets it
   active on the session (`session.activeOrganizationId`).
4. `getCurrentOrgId()` (`lib/auth/session.ts`, cached per request) is the single
   tenancy seam: every page/route/repository derives `orgId` from the active org.
   It redirects to `/login` (no session) or `/onboarding` (no active org).
5. `proxy.ts` is the edge gate: public paths (`/`, `/login`, `/accept-invitation`,
   `/api/auth`), cookie-presence login gate, nonce CSP (+ `unsafe-eval` in dev
   only), and a rate limit on `/api/evaluate`.
6. Invite teammates at `/settings/organization/members` → they get an emailed
   `/accept-invitation/[id]` link (printed to stdout when `EMAIL_TRANSPORT=console`).
