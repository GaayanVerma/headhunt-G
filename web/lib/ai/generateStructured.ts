import { generateText, Output, type LanguageModel } from "ai";
import type { z } from "zod";
import { EvaluationEngineError, type ZodIssues } from "./errors";

export interface GenerateStructuredArgs<T> {
  model: LanguageModel;
  /** Strict schema the final result must satisfy. */
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  /**
   * Looser schema for the model call (defaults to `schema`). Lets `normalize`
   * repair clampable values before strict validation rather than forcing a retry.
   */
  genSchema?: z.ZodTypeAny;
  /** Optional pre-validation transform (e.g. clamp numeric ranges). */
  normalize?: (raw: unknown) => unknown;
  /** Maps a failure to a domain-specific error. Defaults to EvaluationEngineError. */
  onError?: (issues: ZodIssues) => Error;
}

/**
 * Structured generation against Claude via the Vercel AI SDK (`generateText` +
 * `Output.object`). The SDK constrains and repairs the model output to the
 * schema; we then optionally `normalize` and validate against the strict
 * `schema`. Any failure is mapped to a domain error via `onError`.
 */
export async function generateStructured<T>({
  model,
  schema,
  system,
  prompt,
  genSchema,
  normalize,
  onError,
}: GenerateStructuredArgs<T>): Promise<T> {
  const fail = (issues: ZodIssues): Error =>
    onError ? onError(issues) : new EvaluationEngineError(issues);

  let raw: unknown;
  try {
    const { output } = await generateText({
      model,
      system,
      prompt,
      temperature: 0,
      output: Output.object({ schema: (genSchema ?? schema) as z.ZodTypeAny }),
    });
    raw = output;
  } catch {
    // Model never produced schema-valid output within the SDK's retry budget.
    throw fail([]);
  }

  const result = schema.safeParse(normalize ? normalize(raw) : raw);
  if (result.success) return result.data;
  throw fail(result.error.issues);
}
