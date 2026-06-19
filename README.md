# HeadHunt

B2B multi-tenant recruiter SaaS — paste a role, add candidates, and let Claude
score the match, with per-organization data isolation.

- **`web/`** — the Next.js 16 application ([setup & env](web/README.md))
- **`docs/phases/`** — phase-by-phase build log (auth + multi-tenancy: `05b-auth-better-auth.md`)
- **`infra/`** — infrastructure (Aurora Serverless v2, Bedrock)

Stack: Next.js 16 / React 19 on Vercel · Better Auth (email + organization plugin)
· Aurora Serverless v2 over the RDS Data API (Drizzle) · Amazon Bedrock (Claude Sonnet).
