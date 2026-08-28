import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ transport: { name: "stub", send: vi.fn() } }));
vi.mock("../transport", () => ({ resolveTransport: () => h.transport }));

import { sendEmail } from "../send";

const MESSAGE = {
  to: "invitee@example.com",
  subject: "Join Acme",
  html: "<p>hi</p>",
  text: "hi",
};

describe("sendEmail", () => {
  beforeEach(() => {
    h.transport.send.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("hands the message to the transport", async () => {
    h.transport.send.mockResolvedValue(undefined);
    await sendEmail(MESSAGE);
    expect(h.transport.send).toHaveBeenCalledWith(MESSAGE);
  });

  it("reports delivery on success", async () => {
    h.transport.send.mockResolvedValue(undefined);
    await expect(sendEmail(MESSAGE)).resolves.toEqual({ delivered: true });
  });

  it("swallows a transport failure and reports it", async () => {
    h.transport.send.mockRejectedValue(new Error("SES is down"));
    // The invitation row is already committed; a dead provider must not 500.
    await expect(sendEmail(MESSAGE)).resolves.toEqual({ delivered: false });
  });

  it("logs the failure with the recipient, not the body", async () => {
    h.transport.send.mockRejectedValue(new Error("SES is down"));
    await sendEmail(MESSAGE);
    const logged = vi.mocked(console.error).mock.calls[0]?.[0] as string;
    expect(logged).toContain("invitee@example.com");
    expect(logged).not.toContain("<p>hi</p>");
  });
});
