provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = var.project
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

locals {
  name = "${var.project}-${var.environment}"
}

# --- Networking ----------------------------------------------------------
# Reuse the account's default VPC for the DB subnet group. The cluster lives
# in the VPC, but access is via the RDS Data API (public HTTPS + IAM), so no
# inbound database ports are opened.

data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

# Latest Aurora PostgreSQL engine version (supports Serverless v2 scale-to-zero
# and the Data API). Resolved dynamically so we never pin a stale version.
data "aws_rds_engine_version" "aurora_pg" {
  engine = "aurora-postgresql"
  latest = true
}

resource "aws_db_subnet_group" "this" {
  name       = "${local.name}-subnets"
  subnet_ids = data.aws_subnets.default.ids
}

# Data API is a separate IAM-authenticated HTTPS endpoint, so the cluster needs
# no inbound rules. Egress only = minimal attack surface.
resource "aws_security_group" "db" {
  name        = "${local.name}-db"
  description = "Aurora Serverless v2 for ${local.name} (Data API only; no direct DB ingress)"
  vpc_id      = data.aws_vpc.default.id

  egress {
    description = "Allow all outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# --- Aurora Serverless v2 cluster ---------------------------------------

resource "aws_rds_cluster" "this" {
  cluster_identifier = local.name
  engine             = "aurora-postgresql"
  engine_mode        = "provisioned" # required for Serverless v2
  engine_version     = data.aws_rds_engine_version.aurora_pg.version
  database_name      = var.db_name

  master_username = var.master_username
  master_password = random_password.master.result

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [aws_security_group.db.id]

  enable_http_endpoint = true # RDS Data API — lets Vercel functions query over HTTPS+IAM
  storage_encrypted    = true

  serverlessv2_scaling_configuration {
    min_capacity             = var.min_capacity
    max_capacity             = var.max_capacity
    seconds_until_auto_pause = var.min_capacity == 0 ? var.seconds_until_auto_pause : null
  }

  # Dev-friendly lifecycle. Flip both to true for production.
  deletion_protection = false
  skip_final_snapshot = true
}

resource "aws_rds_cluster_instance" "this" {
  identifier         = "${local.name}-1"
  cluster_identifier = aws_rds_cluster.this.id
  instance_class     = "db.serverless"
  engine             = aws_rds_cluster.this.engine
  engine_version     = aws_rds_cluster.this.engine_version
}
