import {
  ConverseCommand,
  type ConverseCommandInput,
  type Message,
  type SystemContentBlock,
  type Tool,
} from "@aws-sdk/client-bedrock-runtime";
import type { z } from "zod";
import { bedrockClient } from "./bedrockClient";
import { EvaluationEngineError } from "./errors";

const MAX_TOKENS = 2048;

export interface ConverseWithToolArgs<T> {
  modelId: string;
  messages: Message[];
  toolSpec: Tool;
  schema: z.ZodType<T>;
  system?: SystemContentBlock[];
  /** Optional pre-validation transform (e.g. clamp numeric ranges). */
  normalize?: (raw: unknown) => unknown;
  retries?: number;
}

/**
 * Structured generation against Claude on Bedrock using Converse **tool use**:
 * the model is forced to call `toolSpec`, whose input we validate with `schema`.
 * On a schema mismatch we feed the validation errors back as a tool result and
 * let the model correct itself, up to `retries` times. Throws
 * {@link EvaluationEngineError} once the budget is exhausted.
 */
export async function converseWithTool<T>({
  modelId,
  messages,
  toolSpec,
  schema,
  system,
  normalize,
  retries = 3,
}: ConverseWithToolArgs<T>): Promise<T> {
  const toolName = toolSpec.toolSpec?.name;
  if (!toolName) {
    throw new EvaluationEngineError([], "Tool spec is missing a name");
  }

  const convo: Message[] = [...messages];
  let lastIssues: z.ZodError["issues"] = [];

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const input: ConverseCommandInput = {
      modelId,
      system,
      messages: convo,
      toolConfig: {
        tools: [toolSpec],
        toolChoice: { tool: { name: toolName } },
      },
      inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0 },
    };

    const response = await bedrockClient.send(new ConverseCommand(input));
    const content =
      response.output && "message" in response.output
        ? response.output.message?.content ?? []
        : [];
    const toolBlock = content.find((block) => "toolUse" in block && block.toolUse);
    const toolUse =
      toolBlock && "toolUse" in toolBlock ? toolBlock.toolUse : undefined;

    if (!toolUse) {
      convo.push({ role: "assistant", content });
      convo.push({
        role: "user",
        content: [{ text: `You must call the ${toolName} tool exactly once.` }],
      });
      lastIssues = [];
      continue;
    }

    const raw = normalize ? normalize(toolUse.input) : toolUse.input;
    const result = schema.safeParse(raw);
    if (result.success) {
      return result.data;
    }

    lastIssues = result.error.issues;
    convo.push({ role: "assistant", content });
    convo.push({
      role: "user",
      content: [
        {
          toolResult: {
            toolUseId: toolUse.toolUseId,
            status: "error",
            content: [
              {
                text: `The submitted values failed validation:\n${result.error.issues
                  .map((issue) => `- ${issue.path.join(".") || "(root)"}: ${issue.message}`)
                  .join("\n")}\nCall ${toolName} again with corrected values.`,
              },
            ],
          },
        },
      ],
    });
  }

  throw new EvaluationEngineError(lastIssues);
}
