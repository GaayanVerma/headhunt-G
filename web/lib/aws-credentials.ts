import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";

/**
 * AWS credentials for the RDS Data API + Bedrock clients.
 *
 * On Vercel (preview/production) `AWS_ROLE_ARN` is set, so we assume that role
 * via Vercel's short-lived OIDC token — no long-lived keys in env. Locally the
 * var is absent, so we return `undefined` and the AWS SDK falls back to the
 * default provider chain (shared config / `AWS_*` env vars).
 */
export function awsCredentials() {
  const roleArn = process.env.AWS_ROLE_ARN;
  return roleArn ? awsCredentialsProvider({ roleArn }) : undefined;
}
