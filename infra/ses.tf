# SES v2 — inert unless email_domain is set. New accounts are sandboxed; request production access in the console.

locals {
  ses_enabled = var.email_domain != ""
}

resource "aws_sesv2_email_identity" "sending_domain" {
  count = local.ses_enabled ? 1 : 0

  email_identity = var.email_domain

  # AWS manages the key pair; mail is unsigned until the ses_dkim_records CNAMEs resolve.
  dkim_signing_attributes {
    next_signing_key_length = "RSA_2048"
  }
}
