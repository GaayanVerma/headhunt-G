# HeadHunt — Infrastructure

Terraform module that provisions the HeadHunt backend: an **Aurora
PostgreSQL Serverless v2** cluster with the **RDS Data API** enabled, a
private **S3 bucket** for résumé storage, and an **IAM role federated with
Vercel's OIDC provider** so the deployed app can reach both without any
long-lived AWS keys.

The app runs on Vercel and talks to AWS over HTTPS: Aurora via the Data API,
S3 via presigned URLs issued using the assumed role. No VPC networking or
connection pooling to manage, and no inbound DB ports are ever opened.

## What gets created

- `aws_rds_cluster` — Aurora PostgreSQL Serverless v2: scale-to-zero, encrypted, Data API on
- `aws_rds_cluster_instance` — one `db.serverless` instance
- `aws_db_subnet_group` + `aws_security_group` — in the default VPC, **no inbound DB ports**
- `aws_secretsmanager_secret` (+ version) — master credentials for the Data API
- `random_password` — generated master password (never hardcoded)
- `aws_s3_bucket` (+ public-access-block, ownership controls, SSE, versioning,
  lifecycle) — private résumé PDF storage, no public access by any path
- `aws_iam_openid_connect_provider` — trusts Vercel's OIDC issuer for your team
- `aws_iam_role` + `aws_iam_role_policy` — least-privilege role (Data API on
  this cluster, read on this secret, put/get on the résumé bucket) assumable
  only by this Vercel project's production and preview deployments

## Prerequisites

- Terraform >= 1.6
- AWS credentials with permissions for RDS, EC2 (VPC read + security group),
  Secrets Manager, S3, and IAM (role + OIDC provider)
- A default VPC in the target region (the module reuses it)
- A Vercel project already created (its name and team slug are required
  inputs — the OIDC trust policy references the project by name)

## Usage

```bash
terraform -chdir=infra init
terraform -chdir=infra plan      # review — creates nothing
terraform -chdir=infra apply     # creates billable resources
```

Copy `terraform.tfvars.example` to `terraform.tfvars` and set
`vercel_team_slug` (no default — must match your actual Vercel team slug or
the OIDC trust policy will trust the wrong team) and, if it differs from
`headhunt`, `vercel_project_name`.

## Wiring the app

After `apply`, read the outputs:

```bash
terraform -chdir=infra output
```

Set these as environment variables on the Vercel project (Preview +
Production):

| Vercel env var       | Terraform output | Notes                                    |
| --------------------- | ----------------- | ---------------------------------------- |
| `AWS_ROLE_ARN`        | `app_role_arn`    | role the app assumes via Vercel OIDC     |
| `AWS_REGION`          | `region`          |                                           |
| `AURORA_CLUSTER_ARN`  | `cluster_arn`     | `resourceArn` for the RDS Data API       |
| `AURORA_SECRET_ARN`   | `secret_arn`      | `secretArn` for the RDS Data API         |
| `AURORA_DATABASE`     | `database_name`   | `database` for the RDS Data API          |
| `RESUME_BUCKET`       | `resume_bucket`   | S3 bucket for résumé PDFs                |

The app also needs `ANTHROPIC_API_KEY` and `AUTH_SECRET` in Vercel — these
are application secrets, not provisioned by this module. See
`web/.env.local.example`.

## Cost (us-east-1, approximate)

- **Compute**: scale-to-zero by default (`min_capacity = 0`). Auto-pauses after
  ~1h idle → roughly $0 when idle; ~$0.12 per ACU-hour while active.
- **Storage**: ~$0.10 per GB-month.
- **Data API**: ~$0.35 per million requests.
- **Secrets Manager**: ~$0.40 per secret-month.

Idle dev cost is a few dollars/month. Verify in Cost Explorer.

## Teardown

```bash
terraform -chdir=infra destroy
```

Removes everything this module created. (`deletion_protection` and
`skip_final_snapshot` are dev-friendly defaults; flip them for production.)

## Security notes

- `terraform.tfstate` contains the generated password in plaintext — it is
  gitignored. For shared or production use, configure a remote backend
  (S3 + DynamoDB lock) with encryption.
- The DB security group opens **no** inbound ports; all access is via the Data API.
- For production set `deletion_protection = true` and `skip_final_snapshot = false`.
