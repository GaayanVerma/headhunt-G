# Vercel ↔ AWS OIDC federation. The deployed app assumes this role via a
# short-lived Vercel OIDC token (no long-lived AWS keys in Vercel env). The role
# is least-privilege: only the Data API on this cluster, read on this one secret,
# and Bedrock invoke for the Anthropic Claude models we use.

data "aws_caller_identity" "current" {}

locals {
  vercel_issuer_host = "oidc.vercel.com/${var.vercel_team_slug}"
}

# Trust Vercel's OIDC IdP (team issuer mode).
resource "aws_iam_openid_connect_provider" "vercel" {
  url            = "https://${local.vercel_issuer_host}"
  client_id_list = ["https://vercel.com/${var.vercel_team_slug}"]
  # AWS validates STS OIDC against its own trust store; thumbprint is no longer
  # used for verification but the API still wants a value.
  thumbprint_list = ["9e99a48a9960b14926bb7f3b02e22da2b0ab7280"]
}

# Allow only this project's preview + production deployments to assume the role.
data "aws_iam_policy_document" "vercel_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.vercel.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${local.vercel_issuer_host}:aud"
      values   = ["https://vercel.com/${var.vercel_team_slug}"]
    }

    condition {
      test     = "StringLike"
      variable = "${local.vercel_issuer_host}:sub"
      values = [
        "owner:${var.vercel_team_slug}:project:${var.vercel_project_name}:environment:production",
        "owner:${var.vercel_team_slug}:project:${var.vercel_project_name}:environment:preview",
      ]
    }
  }
}

resource "aws_iam_role" "app" {
  name                 = "${local.name}-app"
  description          = "Least-privilege role assumed by the ${var.vercel_project_name} Vercel app via OIDC."
  assume_role_policy   = data.aws_iam_policy_document.vercel_trust.json
  max_session_duration = 3600
}

# Least-privilege app permissions: Data API on this cluster, this secret, Bedrock.
data "aws_iam_policy_document" "app" {
  statement {
    sid    = "AuroraDataAPI"
    effect = "Allow"
    actions = [
      "rds-data:ExecuteStatement",
      "rds-data:BatchExecuteStatement",
      "rds-data:BeginTransaction",
      "rds-data:CommitTransaction",
      "rds-data:RollbackTransaction",
    ]
    resources = [aws_rds_cluster.this.arn]
  }

  statement {
    sid       = "AuroraSecret"
    effect    = "Allow"
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [aws_secretsmanager_secret.db.arn]
  }

  statement {
    sid       = "ResumeBucketObjects"
    effect    = "Allow"
    actions   = ["s3:PutObject", "s3:GetObject"]
    resources = ["${aws_s3_bucket.resumes.arn}/*"]
  }
  # Scoped to our identity, so the role cannot send as any other domain in the account.
  dynamic "statement" {
    for_each = local.ses_enabled ? [1] : []
    content {
      sid       = "SendTransactionalEmail"
      effect    = "Allow"
      actions   = ["ses:SendEmail", "ses:SendRawEmail"]
      resources = [aws_sesv2_email_identity.sending_domain[0].arn]
    }
  }

  # Bedrock removed: the AI layer now calls the Anthropic API via the Vercel AI
  # SDK (ANTHROPIC_API_KEY), so the app role no longer needs bedrock:InvokeModel.
}

resource "aws_iam_role_policy" "app" {
  name   = "${local.name}-app"
  role   = aws_iam_role.app.id
  policy = data.aws_iam_policy_document.app.json
}
