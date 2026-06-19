import { z } from "zod";

/**
 * Server-side environment, validated at module load so misconfiguration fails
 * fast and loudly instead of surfacing as a confusing runtime error deep in a
 * request. Never import this from client components.
 */
const envSchema = z.object({
  AWS_REGION: z.string().min(1).default("us-east-1"),
  AURORA_CLUSTER_ARN: z.string().min(1, "AURORA_CLUSTER_ARN is required"),
  AURORA_SECRET_ARN: z.string().min(1, "AURORA_SECRET_ARN is required"),
  AURORA_DATABASE: z.string().min(1).default("headhunt"),
  BEDROCK_MODEL_ID: z.string().min(1, "BEDROCK_MODEL_ID is required"),
  // Optional cheaper model (e.g. Haiku inference profile) for a pre-screen pass.
  BEDROCK_PRESCREEN_MODEL_ID: z.string().min(1).optional(),

  // Better Auth — AUTH_SECRET signs sessions; AUTH_URL is the base URL.
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  AUTH_URL: z.string().url().optional(),
});

export const env = envSchema.parse(process.env);

export type Env = z.infer<typeof envSchema>;
