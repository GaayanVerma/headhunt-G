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
