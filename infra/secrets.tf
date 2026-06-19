# Master credentials are generated here and stored in Secrets Manager. The RDS
# Data API reads them by ARN, so the plaintext password never leaves AWS or
# appears in application config.

resource "random_password" "master" {
  length  = 32
  special = true
  # Exclude characters Aurora disallows in master passwords: / @ " and space.
  override_special = "!#$%^*()-_=+[]{}"
}

resource "aws_secretsmanager_secret" "db" {
  name        = "${local.name}/aurora/master"
  description = "Aurora master credentials for ${local.name} (used by the RDS Data API)."

  # Dev: no recovery window, so destroy/re-apply doesn't collide on the secret name.
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret_version" "db" {
  secret_id = aws_secretsmanager_secret.db.id
  secret_string = jsonencode({
    username = var.master_username
    password = random_password.master.result
    engine   = "postgres"
    host     = aws_rds_cluster.this.endpoint
    port     = aws_rds_cluster.this.port
    dbname   = var.db_name
  })
}
