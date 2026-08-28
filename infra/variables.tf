variable "region" {
  description = "AWS region. Must support Aurora Serverless v2."
  type        = string
  default     = "us-east-1"
}

variable "project" {
  description = "Project name, used to prefix resources."
  type        = string
  default     = "headhunt"
}

variable "environment" {
  description = "Deployment environment (dev, staging, prod)."
  type        = string
  default     = "dev"
}

variable "db_name" {
  description = "Initial database created inside the cluster."
  type        = string
  default     = "headhunt"
}

variable "master_username" {
  description = "Aurora master username."
  type        = string
  default     = "headhunt_admin"
}

variable "min_capacity" {
  description = "Aurora Serverless v2 minimum ACUs. 0 enables scale-to-zero / auto-pause."
  type        = number
  default     = 0
}

variable "max_capacity" {
  description = "Aurora Serverless v2 maximum ACUs."
  type        = number
  default     = 2
}

variable "seconds_until_auto_pause" {
  description = "Idle seconds before the cluster auto-pauses. Only applies when min_capacity = 0. Min 300, max 86400."
  type        = number
  default     = 3600
}

# --- Vercel OIDC federation ---------------------------------------------

variable "vercel_team_slug" {
  description = "Vercel team slug — the path segment in your team URL (used in the OIDC issuer + sub claim). No default: must match your actual Vercel team or the OIDC trust policy will point at the wrong team."
  type        = string
}

variable "vercel_project_name" {
  description = "Vercel project name the deployed app runs as (scopes which project may assume the AWS role). Must already exist as a Vercel project — the OIDC sub claim references it by name."
  type        = string
  default     = "headhunt"
}

# --- Transactional email (SES) ------------------------------------------

variable "email_domain" {
  description = "Domain to send invitation email from, e.g. headhuntdev.com. Leave empty to skip SES provisioning entirely (the app then runs with EMAIL_TRANSPORT=console). You must publish the DKIM/SPF/DMARC records from the outputs before mail authenticates."
  type        = string
  default     = ""
}
