import { beforeEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/env", () => ({
  env: { BEDROCK_MODEL_ID: "test-model", AWS_REGION: "us-east-1" },
}));
vi.mock("@/lib/ai/bedrockClient", () => ({ bedrockClient: { send } }));

import { CandidateNormalizationError } from "./errors";
import { normalizeCandidate } from "./normalizeCandidate";

const reply = (text: string) => ({
  output: { message: { content: [{ text }] } },
});

const validProfile = {
  name: "Ada Okonkwo",
  headline: "Staff Engineer",
  skills: ["Go", "PostgreSQL"],
  experiences: [{ title: "Staff Engineer", company: "Acme" }],
  education: [{ school: "MIT" }],
};

describe("normalizeCandidate", () => {
  beforeEach(() => {
    send.mockReset();
  });

  it("returns a CandidateProfile for a valid response", async () => {
    send.mockResolvedValueOnce(reply(JSON.stringify(validProfile)));

    const profile = await normalizeCandidate("Ada Okonkwo — Staff Engineer");

    expect(profile.name).toBe("Ada Okonkwo");
    expect(profile.skills).toEqual(["Go", "PostgreSQL"]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("retries when the first reply is invalid JSON and succeeds on the second", async () => {
    send
      .mockResolvedValueOnce(reply("Sure, here you go (not json)"))
      .mockResolvedValueOnce(reply(JSON.stringify(validProfile)));

    const profile = await normalizeCandidate("...");

    expect(profile.name).toBe("Ada Okonkwo");
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("strips a markdown code fence around the JSON", async () => {
    send.mockResolvedValueOnce(
      reply("```json\n" + JSON.stringify(validProfile) + "\n```"),
    );

    const profile = await normalizeCandidate("...");

    expect(profile.headline).toBe("Staff Engineer");
  });

  it("applies array defaults for a sparse profile", async () => {
    send.mockResolvedValueOnce(reply(JSON.stringify({ name: "Solo" })));

    const profile = await normalizeCandidate("...");

    expect(profile.skills).toEqual([]);
    expect(profile.experiences).toEqual([]);
    expect(profile.education).toEqual([]);
  });

  it("throws CandidateNormalizationError after exhausting retries", async () => {
    send.mockResolvedValue(reply(JSON.stringify({ skills: "not-an-array" })));

    await expect(normalizeCandidate("...")).rejects.toBeInstanceOf(
      CandidateNormalizationError,
    );
    expect(send).toHaveBeenCalledTimes(3); // initial attempt + 2 retries
  });
});
