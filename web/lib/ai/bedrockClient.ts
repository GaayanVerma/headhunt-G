import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { env } from "@/lib/env";

/**
 * Singleton Amazon Bedrock Runtime client. Credentials come from the standard
 * AWS provider chain; the model is selected per request via `env.BEDROCK_MODEL_ID`.
 * Server-only — never import from a Client Component.
 */
export const bedrockClient = new BedrockRuntimeClient({ region: env.AWS_REGION });
