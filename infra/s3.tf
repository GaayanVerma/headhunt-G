# --- Résumé storage (private S3) ----------------------------------------
# Candidate résumé PDFs. Never public: the app writes via the OIDC role
# (s3:PutObject) and serves reads through short-lived presigned GET URLs issued
# by an org-scoped Next.js route. One object per candidate
# (resumes/<orgId>/<candidateId>.pdf).

resource "aws_s3_bucket" "resumes" {
  # S3 bucket names are globally unique; suffix with the account id for a
  # deterministic, collision-free name.
  bucket = "${local.name}-resumes-${data.aws_caller_identity.current.account_id}"
}

# No public access by any path.
resource "aws_s3_bucket_public_access_block" "resumes" {
  bucket                  = aws_s3_bucket.resumes.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Disable ACLs entirely — the bucket owner owns every object.
resource "aws_s3_bucket_ownership_controls" "resumes" {
  bucket = aws_s3_bucket.resumes.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

# Encrypt at rest (SSE-S3) with bucket keys to cut KMS-style request overhead.
resource "aws_s3_bucket_server_side_encryption_configuration" "resumes" {
  bucket = aws_s3_bucket.resumes.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

# Keep prior versions so a re-uploaded résumé can be recovered.
resource "aws_s3_bucket_versioning" "resumes" {
  bucket = aws_s3_bucket.resumes.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Housekeeping: drop abandoned multipart uploads.
resource "aws_s3_bucket_lifecycle_configuration" "resumes" {
  bucket = aws_s3_bucket.resumes.id

  rule {
    id     = "abort-incomplete-multipart-uploads"
    status = "Enabled"

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}
