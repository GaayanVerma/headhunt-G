import {
  ConverseCommand,
  type ConverseCommandInput,
} from "@aws-sdk/client-bedrock-runtime";
import type { z } from "zod";
import { env } from "@/lib/env";
import { bedrockClient } from "./bedrockClient";
import type { ZodIssues } from "./errors";

/** Retry budget for a schema mismatch or malformed JSON, after the first attempt. */
export const MAX_RETRIES = 2;
const MAX_TOKENS = 2048;

/** Strip a ```json ... ``` fence if the model wrapped its output in one. */
function extractJson(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fence ? fence[1].trim() : trimmed;
}

async function invoke(prompt: string): Promise<string> {
  const input: ConverseCommandInput = {
    modelId: env.BEDROCK_MODEL_ID,
    messages: [{ role: "user", content: [{ text: prompt }] }],
    // temperature 0 for deterministic structured output (valid on Sonnet 4.x).
    inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0 },
  };

  const response = await bedrockClient.send(new ConverseCommand(input));
  const message =
    response.output && "message" in response.output
      ? response.output.message
      : undefined;
  const block = message?.content?.[0];
  const text = block && "text" in block ? block.text : undefined;

  if (!text) {
    throw new Error("Bedrock Converse returned an empty response");
  }
  return text;
}

export interface StructuredConverseArgs<T> {
  schema: z.ZodType<T>;
  prompt: string;
  onExhausted: (issues: ZodIssues) => Error;
  retries?: number;
}

/**
 * One-shot structured generation against Claude on Bedrock: prompt → JSON →
 * Zod-validated object. Retries with a corrective follow-up prompt when the
 * reply is not valid JSON or fails schema validation; throws the error produced
 * by `onExhausted` once the retry budget is spent.
 */
export async function structuredConverse<T>({
  schema,
  prompt,
  onExhausted,
  retries = MAX_RETRIES,
}: StructuredConverseArgs<T>): Promise<T> {
  let currentPrompt = prompt;
  let lastIssues: ZodIssues = [];

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const text = await invoke(currentPrompt);

    let candidate: unknown;
    try {
      candidate = JSON.parse(extractJson(text));
    } catch {
      lastIssues = [];
      currentPrompt = `${prompt}\n\nYour previous reply was not valid JSON. Respond with ONLY a single JSON object and no other text.`;
      continue;
    }

    const result = schema.safeParse(candidate);
    if (result.success) {
      return result.data;
    }

    lastIssues = result.error.issues;
    currentPrompt = `${prompt}\n\nYour previous reply did not match the required schema. Fix these problems and respond with ONLY the corrected JSON object:\n${result.error.issues
      .map((issue) => `- ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n")}`;
  }

  throw onExhausted(lastIssues);
}
