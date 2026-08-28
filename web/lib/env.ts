import { z } from "zod";

/**
 * Server-side environment, validated at module load so misconfiguration fails
 * fast and loudly instead of surfacing as a confusing runtime error deep in a
 * request. Never import this from client components.
 */
const envSchema = z.object({
  AWS_REGION: z.string().min(1).default("us-east-1"),
  // Set on Vercel (preview/prod) to assume the app role via OIDC; absent locally.
  AWS_ROLE_ARN: z.string().min(1).optional(),
  AURORA_CLUSTER_ARN: z.string().min(1, "AURORA_CLUSTER_ARN is required"),
  AURORA_SECRET_ARN: z.string().min(1, "AURORA_SECRET_ARN is required"),
  AURORA_DATABASE: z.string().min(1).default("headhunt"),
  // Private S3 bucket for résumé PDFs. Optional so the app boots before the
  // bucket is provisioned; the storage layer throws clearly if used unset.
  RESUME_BUCKET: z.string().min(1).optional(),
  // Anthropic API via the Vercel AI SDK; ANTHROPIC_API_KEY authenticates @ai-sdk/anthropic.
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-4-6"),
  // Optional cheaper model (e.g. claude-haiku-4-5) for a pre-screen pass.
  ANTHROPIC_PRESCREEN_MODEL: z.string().min(1).optional(),

  // Better Auth — AUTH_SECRET signs sessions; AUTH_URL is the base URL.
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  AUTH_URL: z.string().url().optional(),

  // Dev escape hatch from invite-only signup. Never enabled in production.
  // Empty string (an unset var in a hosting UI) must fall back to false, not throw.
  PUBLIC_SIGNUP_ENABLED: z.preprocess(
    (v) => (v === "" ? undefined : v),
    z.stringbool().default(false),
  ),

  // Transactional email. `console` prints to stdout, so local dev needs no SES identity.
  EMAIL_TRANSPORT: z.enum(["ses", "console"]).default("console"),
  // Required when EMAIL_TRANSPORT=ses — see the refinement below.
  EMAIL_FROM: z.string().min(1).optional(),
  EMAIL_REPLY_TO: z.string().min(1).optional(),
  // SES need not live in the same region as Aurora; defaults to AWS_REGION.
  SES_REGION: z.string().min(1).optional(),
});

export const env = envSchema
  .refine((value) => value.EMAIL_TRANSPORT !== "ses" || Boolean(value.EMAIL_FROM), {
    error: "EMAIL_FROM is required when EMAIL_TRANSPORT=ses",
    path: ["EMAIL_FROM"],
  })
  .parse(process.env);

export type Env = z.infer<typeof envSchema>;
