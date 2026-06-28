# HeadHunt

> Founder-facing candidate intelligence. Paste a role, add candidates, and let
> Claude score the match — career trajectory, proof of work, and startup-readiness
> signals, each backed by evidence. A B2B multi-tenant recruiter SaaS where every
> organization's roles, candidates, and evaluations are fully isolated.

See [`PRODUCT.md`](PRODUCT.md) for the product thesis and [`DESIGN.md`](DESIGN.md)
for the visual direction.

---

## Architecture

```
Browser ──► Next.js 16 (App Router, React 19) on Vercel
               │  Better Auth (email/password + organization plugin)
               │
               ├─► Anthropic API  (Claude Sonnet 4.6) via the Vercel AI SDK
               │     role structuring · candidate normalization · scoring
               │
               └─► AWS, reached with NO long-lived keys (Vercel OIDC → IAM role)
                     ├─ Aurora Serverless v2 (PostgreSQL) over the RDS Data API  ◄─ Drizzle ORM
                     └─ S3 (private bucket) for résumé PDFs
```

| Layer      | Choice                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | **Next.js 16** (App Router, React 19, TypeScript strict) on **Vercel**                                                                                  |
| Auth       | **Better Auth** — email/password + the **organization plugin** for multi-tenancy (owns `user`/`session`/`account`/`organization`/`member`/`invitation`) |
| Database   | **Aurora Serverless v2 (PostgreSQL)** over the **RDS Data API** via **Drizzle ORM** — no VPC networking, no connection pooling                          |
| AI         | **Anthropic API** (Claude Sonnet 4.6 by default) via the **Vercel AI SDK** (`ai` + `@ai-sdk/anthropic`)                                                 |
| Storage    | **S3** private bucket for résumé PDFs                                                                                                                   |
| Cloud auth | **Vercel OIDC → AWS IAM role** federation — no static AWS keys in Vercel                                                                                |
| Styling    | Token-based CSS design system (editorial / dark-luxury direction)                                                                                       |
| Infra      | **Terraform** (`infra/`) provisions Aurora + Data API + Secrets Manager + S3 + IAM OIDC                                                                 |

---

## Repository layout

| Path                       | What                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [`web/`](web/)             | The Next.js application — all app code, tests, and DB scripts ([`web/README.md`](web/README.md) covers internals)          |
| [`infra/`](infra/)         | Terraform module: Aurora Serverless v2, RDS Data API, Secrets Manager, S3, IAM OIDC ([`infra/README.md`](infra/README.md)) |
| `PRODUCT.md` / `DESIGN.md` | Product thesis and design system                                                                                           |

> Within `web/`, `app/` is split into route groups: `(marketing)` (public landing),
> `(auth)` (login/onboarding), and `(app)` (the authenticated recruiter shell).

---

## Prerequisites

- **Node.js 20+** and npm
- An **AWS account** with the AWS CLI configured (`aws configure` or `aws sso login`)
- **Terraform ≥ 1.6** (to provision the database and IAM)
- An **Anthropic API key** — <https://console.anthropic.com>
- A **Vercel account** + the Vercel CLI (`npm i -g vercel`), only needed to deploy

---

## Getting started (from scratch)

### 1 — Provision AWS infrastructure

The app has no local-Postgres mode; it always speaks to Aurora over the Data API,
so you need a cluster before running anything. The Terraform module creates one
(scale-to-zero by default, so it's cheap when idle).

```bash
# from the repo root
cp infra/terraform.tfvars.example infra/terraform.tfvars   # optional: override region, etc.
terraform -chdir=infra init
terraform -chdir=infra plan      # review — creates nothing
terraform -chdir=infra apply     # creates billable resources
```

Grab the outputs you'll need for env vars:

```bash
terraform -chdir=infra output     # cluster_arn, secret_arn, resume_bucket, app_role_arn, region
```

See [`infra/README.md`](infra/README.md) for what gets created and the cost knobs
(`min_capacity`, `seconds_until_auto_pause`).

### 2 — Configure the app

```bash
cd web
npm install
cp .env.local.example .env.local
```

Fill `.env.local` from the Terraform outputs above, your Anthropic key, and a
freshly generated auth secret:

```bash
openssl rand -base64 32     # paste as AUTH_SECRET
```

(Local AWS credentials come from your default AWS chain — leave `AWS_ROLE_ARN`
unset locally; it's only used on Vercel.)

### 3 — Set up the database

```bash
npm run db:migrate    # apply Drizzle migrations via the custom Data API runner
npm run db:seed       # seed a dev org, user, and sample roles/candidates
```

The seed creates a ready-to-use login:

```
email:    test@headhunt.dev
password: HeadHunt-test-2026
```

### 4 — Run it

```bash
npm run dev           # http://localhost:3000
```

Open <http://localhost:3000>, click **Sign in**, and log in with the seed
credentials above.

---

## Environment variables

Validated at boot in [`web/lib/env.ts`](web/lib/env.ts) — a missing required
value fails fast. Full template in [`web/.env.local.example`](web/.env.local.example).

| Variable                    | Required | Default             | Purpose                                                                                                      |
| --------------------------- | -------- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `AWS_REGION`                | no       | `us-east-1`         | Region of the Aurora cluster. **Pin this on Vercel** (it otherwise defaults to the function region).         |
| `AWS_ROLE_ARN`              | no       | —                   | IAM role assumed via OIDC **on Vercel only**. Unset locally → default credential chain.                      |
| `AURORA_CLUSTER_ARN`        | **yes**  | —                   | `resourceArn` for the RDS Data API (`terraform output cluster_arn`).                                         |
| `AURORA_SECRET_ARN`         | **yes**  | —                   | Secrets Manager ARN with the DB master creds (`terraform output secret_arn`).                                |
| `AURORA_DATABASE`           | no       | `headhunt`          | Database name.                                                                                               |
| `RESUME_BUCKET`             | no       | —                   | Private S3 bucket for résumé PDFs (`terraform output resume_bucket`).                                        |
| `ANTHROPIC_API_KEY`         | **yes**  | —                   | Authenticates `@ai-sdk/anthropic`.                                                                           |
| `ANTHROPIC_MODEL`           | no       | `claude-sonnet-4-6` | Primary model for structuring/scoring.                                                                       |
| `ANTHROPIC_PRESCREEN_MODEL` | no       | —                   | Optional cheaper model (e.g. `claude-haiku-4-5`) for a pre-screen pass.                                      |
| `AUTH_SECRET`               | **yes**  | —                   | Signs Better Auth sessions (`openssl rand -base64 32`).                                                      |
| `AUTH_URL`                  | no       | —                   | App base URL (local: `http://localhost:3000`). On Vercel it's derived from the deployment URL — leave unset. |

---

## Commands

Run from `web/`:

| Command                                                     | What it does                                                                                         |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run dev`                                               | Start the dev server on `:3000`                                                                      |
| `npm run build`                                             | Production build (Next auto-loads `.env.local`)                                                      |
| `npm start`                                                 | Serve the production build                                                                           |
| `npm run lint`                                              | ESLint                                                                                               |
| `npm test`                                                  | Vitest unit tests                                                                                    |
| `node --env-file=.env.local ./node_modules/.bin/vitest run` | **Full** suite incl. integration tests (these hit the real Aurora Data API, so they need env loaded) |
| `npm run test:coverage`                                     | Coverage gate (env-loaded; thresholds: lines/stmts/funcs 80, branches 70)                            |
| `npm run db:generate`                                       | Generate a Drizzle migration from schema changes                                                     |
| `npm run db:migrate`                                        | Apply migrations (custom Data API runner)                                                            |
| `npm run db:seed`                                           | Seed dev data (idempotent)                                                                           |

---

## Database

The app uses the **RDS Data API** (HTTPS + IAM) — there's no pooled connection,
and the Drizzle adapter runs without transactions.

Schema changes flow:

```bash
# 1. edit web/lib/db/schema.ts
npm run db:generate     # writes a new SQL migration under web/lib/db/migrations
npm run db:migrate      # applies it
```

> **Why a custom migrator?** `drizzle-kit migrate` exits non-zero with no useful
> error over the `aws-data-api` driver and creates no tables, so migrations are
> applied by [`web/lib/db/migrate.mjs`](web/lib/db/migrate.mjs), which reads the
> Drizzle journal and applies each pending migration by hash.

---

## Deployment (Vercel + AWS OIDC)

The app authenticates to AWS by **assuming an IAM role via Vercel's OIDC token** —
no `AWS_ACCESS_KEY_ID` ever lives in Vercel.

### One-time AWS setup

`terraform -chdir=infra apply` (step 1 above) already created the Vercel OIDC
provider and the app role. Make the role trust _your_ Vercel project by setting
these in `infra/terraform.tfvars`, then re-applying:

```hcl
vercel_team_slug    = "your-team-slug"     # the path segment in your Vercel team URL
vercel_project_name = "your-project-name"  # the Vercel project the app deploys as
```

Note the role ARN: `terraform -chdir=infra output app_role_arn`.

### Link and configure Vercel

```bash
cd web
vercel link                       # link this directory to a Vercel project
```

Set environment variables for **Production** and **Preview** (dashboard or
`vercel env add`):

| Variable             | Value                                    |
| -------------------- | ---------------------------------------- |
| `AWS_ROLE_ARN`       | `app_role_arn` from Terraform            |
| `AWS_REGION`         | your region — **must be set explicitly** |
| `AURORA_CLUSTER_ARN` | `cluster_arn` from Terraform             |
| `AURORA_SECRET_ARN`  | `secret_arn` from Terraform              |
| `AURORA_DATABASE`    | `headhunt`                               |
| `RESUME_BUCKET`      | `resume_bucket` from Terraform           |
| `ANTHROPIC_API_KEY`  | your Anthropic key                       |
| `AUTH_SECRET`        | a fresh `openssl rand -base64 32`        |

Do **not** set `AUTH_URL` on Vercel — Better Auth derives the base URL (and
trusted origins) from the deployment URL automatically.

### Deploy

```bash
vercel              # build + deploy a Preview
vercel --prod       # promote to Production
```

…or connect the GitHub repo so pushes build Preview deployments automatically,
then promote from the Vercel dashboard.

### Post-deploy smoke check

- `GET /roles` while logged out → redirects to `/login`
- `GET /api/roles` while logged out → `401`
- Sign up → create org → create a role (exercises OIDC → Data API write)

---

## Security notes

- **No static AWS keys in Vercel** — credentials are minted per-request by
  assuming the IAM role via OIDC ([`web/lib/aws-credentials.ts`](web/lib/aws-credentials.ts)).
- **Per-request nonce CSP** + HSTS/X-Frame-Options/etc. and a rate limit on the
  AI path are enforced in [`web/proxy.ts`](web/proxy.ts).
- The IAM role is least-privilege: Data API on the one cluster, `GetSecretValue`
  on the one secret, S3 on the one bucket.

---

## Troubleshooting

| Symptom                                                      | Fix                                                                                                                              |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `ZodError … AURORA_CLUSTER_ARN is required` at boot          | A required env var is missing from `.env.local`.                                                                                 |
| AWS `AccessDenied` / credentials errors locally              | Configure the default chain (`aws configure` / `aws sso login`) with Data API + Secrets Manager access.                          |
| `403 MISSING_OR_NULL_ORIGIN` / `INVALID_ORIGIN` on sign-in   | Better Auth's origin check requires the request `Origin` to equal `AUTH_URL`. For headless `curl`, add `-H "Origin: $AUTH_URL"`. |
| Integration tests fail at import (`AUTH_SECRET … undefined`) | Run them env-loaded: `node --env-file=.env.local ./node_modules/.bin/vitest run`.                                                |
| `drizzle-kit migrate` does nothing                           | Expected over the Data API — use `npm run db:migrate`.                                                                           |
| `next build` rejects `--env-file`                            | Don't pass it; Next auto-loads `.env.local`.                                                                                     |

---

## License

See [`LICENSE`](LICENSE).
