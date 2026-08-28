output "cluster_arn" {
  description = "Aurora cluster ARN — the resourceArn for the RDS Data API."
  value       = aws_rds_cluster.this.arn
}

output "secret_arn" {
  description = "Secrets Manager ARN holding master credentials — the secretArn for the RDS Data API."
  value       = aws_secretsmanager_secret.db.arn
}

output "database_name" {
  description = "Database name to pass to the RDS Data API."
  value       = var.db_name
}

output "cluster_endpoint" {
  description = "Writer endpoint. Not needed for the Data API; useful for psql over a tunnel."
  value       = aws_rds_cluster.this.endpoint
}

output "region" {
  description = "Region the cluster lives in."
  value       = var.region
}

output "app_role_arn" {
  description = "IAM role ARN the Vercel app assumes via OIDC — set as AWS_ROLE_ARN in Vercel env."
  value       = aws_iam_role.app.arn
}

output "resume_bucket" {
  description = "Private S3 bucket for résumé PDFs — set as RESUME_BUCKET in Vercel + web/.env.local."
  value       = aws_s3_bucket.resumes.bucket
}

# --- Transactional email (SES) --- all null when var.email_domain is unset.

output "ses_from_domain" {
  description = "Verified sending domain. EMAIL_FROM must be an address on it."
  value       = local.ses_enabled ? aws_sesv2_email_identity.sending_domain[0].email_identity : null
}

output "ses_dkim_records" {
  description = "Publish each as a CNAME: <token>._domainkey.<domain> -> <token>.dkim.amazonses.com. Mail is unsigned until these resolve."
  value = local.ses_enabled ? [
    for token in aws_sesv2_email_identity.sending_domain[0].dkim_signing_attributes[0].tokens : {
      name  = "${token}._domainkey.${var.email_domain}"
      type  = "CNAME"
      value = "${token}.dkim.amazonses.com"
    }
  ] : null
}

output "ses_spf_record" {
  description = "Publish on the sending domain so SES-sent mail passes SPF."
  value = local.ses_enabled ? {
    name  = var.email_domain
    type  = "TXT"
    value = "v=spf1 include:amazonses.com ~all"
  } : null
}

output "ses_dmarc_record" {
  description = "Suggested starting DMARC policy. Move to p=quarantine once reports look clean."
  value = local.ses_enabled ? {
    name  = "_dmarc.${var.email_domain}"
    type  = "TXT"
    value = "v=DMARC1; p=none; rua=mailto:dmarc@${var.email_domain}"
  } : null
}
