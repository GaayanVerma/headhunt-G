variable "region" {
  description = "AWS region. Must support Aurora Serverless v2 and Bedrock Claude (us-east-1, us-west-2)."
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
