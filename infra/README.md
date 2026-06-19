# HeadHunt — Infrastructure (Aurora Serverless v2)

Terraform module that provisions the HeadHunt data store: an **Aurora
PostgreSQL Serverless v2** cluster with the **RDS Data API** enabled, plus a
Secrets Manager secret holding the master credentials.

The app runs on Vercel and talks to this database over the Data API (HTTPS +
IAM), so there is no VPC networking or connection pooling to manage.

## What gets created

- `aws_rds_cluster` — Aurora PostgreSQL Serverless v2: scale-to-zero, encrypted, Data API on
- `aws_rds_cluster_instance` — one `db.serverless` instance
- `aws_db_subnet_group` + `aws_security_group` — in the default VPC, **no inbound DB ports**
- `aws_secretsmanager_secret` (+ version) — master credentials for the Data API
- `random_password` — generated master password (never hardcoded)

## Prerequisites

- Terraform >= 1.6
- AWS credentials with permissions for RDS, EC2 (VPC read + security group), and Secrets Manager
- A default VPC in the target region (the module reuses it)

## Usage

```bash
terraform -chdir=infra init
terraform -chdir=infra plan      # review — creates nothing
terraform -chdir=infra apply     # creates billable resources
```

Optional overrides: copy `terraform.tfvars.example` to `terraform.tfvars`.

## Wiring the app

After `apply`, read the outputs:

```bash
terraform -chdir=infra output
```

The Next.js RDS Data API client needs three values:

| Output          | RDS Data API field |
| --------------- | ------------------ |
| `cluster_arn`   | `resourceArn`      |
| `secret_arn`    | `secretArn`        |
| `database_name` | `database`         |

Set these as environment variables in Vercel (e.g. `AURORA_CLUSTER_ARN`,
`AURORA_SECRET_ARN`, `AURORA_DATABASE`, `AWS_REGION`).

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
