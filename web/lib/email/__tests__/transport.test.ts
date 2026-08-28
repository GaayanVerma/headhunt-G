import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  send: vi.fn(),
  clientConfig: undefined as unknown,
  env: {
    AWS_REGION: "ap-south-1",
    SES_REGION: undefined as string | undefined,
    EMAIL_TRANSPORT: "ses" as "ses" | "console",
    EMAIL_FROM: "HeadHunt <no-reply@example.com>" as string | undefined,
    EMAIL_REPLY_TO: undefined as string | undefined,
  },
}));

vi.mock("@aws-sdk/client-sesv2", () => ({
  SESv2Client: class {
    send = h.send;
    constructor(config: unknown) {
      h.clientConfig = config;
    }
  },
  SendEmailCommand: class {
    constructor(public input: Record<string, unknown>) {}
  },
}));
vi.mock("@/lib/aws-credentials", () => ({ awsCredentials: () => undefined }));
vi.mock("@/lib/env", () => ({ env: h.env }));

const MESSAGE = { to: "a@example.com", subject: "Subj", html: "<p>h</p>", text: "t" };

/** resolveTransport() memoizes per process, so each case gets a fresh module. */
async function freshModule() {
  vi.resetModules();
  return import("../transport");
}

beforeEach(() => {
  h.send.mockReset().mockResolvedValue(undefined);
  h.clientConfig = undefined;
  h.env.SES_REGION = undefined;
  h.env.EMAIL_TRANSPORT = "ses";
  h.env.EMAIL_REPLY_TO = undefined;
});
afterEach(() => vi.restoreAllMocks());

describe("sesTransport", () => {
  it("sends both the html and text parts", async () => {
    const { sesTransport } = await freshModule();
    await sesTransport().send(MESSAGE);
    const { input } = h.send.mock.calls[0][0];
    expect(input.Content.Simple.Subject.Data).toBe("Subj");
    expect(input.Content.Simple.Body.Html.Data).toBe("<p>h</p>");
    expect(input.Content.Simple.Body.Text.Data).toBe("t");
  });

  it("sends from the configured address to the recipient", async () => {
    const { sesTransport } = await freshModule();
    await sesTransport().send(MESSAGE);
    const { input } = h.send.mock.calls[0][0];
    expect(input.FromEmailAddress).toBe("HeadHunt <no-reply@example.com>");
    expect(input.Destination.ToAddresses).toEqual(["a@example.com"]);
  });

  it("omits reply-to when unset", async () => {
    const { sesTransport } = await freshModule();
    await sesTransport().send(MESSAGE);
    expect(h.send.mock.calls[0][0].input.ReplyToAddresses).toBeUndefined();
  });

  it("passes reply-to when set", async () => {
    h.env.EMAIL_REPLY_TO = "team@example.com";
    const { sesTransport } = await freshModule();
    await sesTransport().send(MESSAGE);
    expect(h.send.mock.calls[0][0].input.ReplyToAddresses).toEqual(["team@example.com"]);
  });

  it("defaults the region to AWS_REGION", async () => {
    const { sesTransport } = await freshModule();
    sesTransport();
    expect(h.clientConfig).toMatchObject({ region: "ap-south-1" });
  });

  it("honours a separate SES region", async () => {
    h.env.SES_REGION = "eu-west-1";
    const { sesTransport } = await freshModule();
    sesTransport();
    expect(h.clientConfig).toMatchObject({ region: "eu-west-1" });
  });

  it("propagates a send failure for sendEmail() to handle", async () => {
    h.send.mockRejectedValue(new Error("Throttled"));
    const { sesTransport } = await freshModule();
    await expect(sesTransport().send(MESSAGE)).rejects.toThrow("Throttled");
  });
});

describe("consoleTransport", () => {
  it("prints the recipient, subject and text body", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const { consoleTransport } = await freshModule();
    await consoleTransport().send(MESSAGE);
    const printed = info.mock.calls[0][0] as string;
    expect(printed).toContain("a@example.com");
    expect(printed).toContain("Subj");
    expect(printed).toContain("t");
  });

  it("never reaches SES", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { consoleTransport } = await freshModule();
    await consoleTransport().send(MESSAGE);
    expect(h.send).not.toHaveBeenCalled();
  });
});

describe("resolveTransport", () => {
  it("selects SES when configured", async () => {
    const { resolveTransport } = await freshModule();
    expect(resolveTransport().name).toBe("ses");
  });

  it("selects the console transport otherwise", async () => {
    h.env.EMAIL_TRANSPORT = "console";
    const { resolveTransport } = await freshModule();
    expect(resolveTransport().name).toBe("console");
  });

  it("builds the transport once per process", async () => {
    const { resolveTransport } = await freshModule();
    expect(resolveTransport()).toBe(resolveTransport());
  });
});
