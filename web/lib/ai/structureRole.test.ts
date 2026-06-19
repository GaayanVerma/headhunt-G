import { beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/env", () => ({
  env: { BEDROCK_MODEL_ID: "test-model", AWS_REGION: "us-east-1" },
}));
vi.mock("@/lib/ai/bedrockClient", () => ({ bedrockClient: { send } }));

import { RoleStructuringError } from "./errors";
import { structureRole } from "./structureRole";

const reply = (text: string) => ({
  output: { message: { content: [{ text }] } },
});

describe("structureRole", () => {
  beforeEach(() => {
    send.mockReset();
  });

  it("returns RoleRequirements for a valid response and applies array defaults", async () => {
    send.mockResolvedValueOnce(
      reply(JSON.stringify({ title: "Backend Engineer", mustHaveSkills: ["Go"] })),
    );

    const requirements = await structureRole("We need a Go backend engineer.");

    expect(requirements.title).toBe("Backend Engineer");
    expect(requirements.mustHaveSkills).toEqual(["Go"]);
    expect(requirements.niceToHaveSkills).toEqual([]);
    expect(requirements.domains).toEqual([]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("retries when the first reply is invalid JSON and succeeds on the second", async () => {
    send
      .mockResolvedValueOnce(reply("not json"))
      .mockResolvedValueOnce(reply(JSON.stringify({ title: "PM" })));

    const requirements = await structureRole("...");

    expect(requirements.title).toBe("PM");
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("throws RoleStructuringError when the response never has a title", async () => {
    send.mockResolvedValue(reply(JSON.stringify({ mustHaveSkills: [] })));

    await expect(structureRole("...")).rejects.toBeInstanceOf(
      RoleStructuringError,
    );
    expect(send).toHaveBeenCalledTimes(3);
  });
});
