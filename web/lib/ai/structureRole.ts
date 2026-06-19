import {
  roleRequirementsSchema,
  type RoleRequirements,
} from "@/lib/domain/role";
import { structuredConverse } from "./converse";
import { RoleStructuringError } from "./errors";
import { buildStructureRolePrompt } from "./prompts/structureRole";

/**
 * Convert a raw pasted job description into validated {@link RoleRequirements}
 * using Claude on Bedrock. Retries on schema mismatch; throws
 * {@link RoleStructuringError} if the model never produces a conforming response.
 */
export async function structureRole(rawJd: string): Promise<RoleRequirements> {
  return structuredConverse({
    schema: roleRequirementsSchema,
    prompt: buildStructureRolePrompt(rawJd),
    onExhausted: (issues) => new RoleStructuringError(issues),
  });
}
