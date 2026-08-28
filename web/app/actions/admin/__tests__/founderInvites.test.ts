import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  requirePlatformAdmin: vi.fn(),
  createFounderInvitation: vi.fn(),
  findFounderInvitationById: vi.fn(),
  revokeFounderInvitation: vi.fn(),
  refreshFounderInvitationExpiry: vi.fn(),
  listRecentFounderInvitations: vi.fn(),
  sendEmail: vi.fn(),
  findUserByEmail: vi.fn(),
}));

vi.mock("@/lib/repositories/user", () => ({ findUserByEmail: h.findUserByEmail }));

vi.mock("@/lib/auth/viewer", () => ({ requirePlatformAdmin: h.requirePlatformAdmin }));
vi.mock("@/lib/repositories/founderInvitation", () => ({
  FOUNDER_INVITE_TTL_MS: 7 * 24 * 60 * 60 * 1000,
  FounderInviteStatus: { Pending: "pending", Accepted: "accepted", Revoked: "revoked" },
  createFounderInvitation: h.createFounderInvitation,
  findFounderInvitationById: h.findFounderInvitationById,
  revokeFounderInvitation: h.revokeFounderInvitation,
  refreshFounderInvitationExpiry: h.refreshFounderInvitationExpiry,
  listRecentFounderInvitations: h.listRecentFounderInvitations,
}));
vi.mock("@/lib/email/send", () => ({ sendEmail: h.sendEmail }));
vi.mock("@/lib/email/urls", () => ({
  founderRegisterUrl: (id: string) => `https://app.test/register/${id}`,
}));

import {
  createFounderInviteAction,
  listFounderInvitesAction,
  resendFounderInviteAction,
  revokeFounderInviteAction,
} from "../founderInvites";

const EXPIRES = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

const INVITE = {
  id: "fi-1",
  email: "founder@example.com",
  name: "Fran Founder",
  suggestedOrgName: "Northwind",
  status: "pending",
  expiresAt: EXPIRES,
};

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

/** requirePlatformAdmin() denies by *throwing* (forbidden()), not returning. */
const DENIED = new Error("FORBIDDEN");

beforeEach(() => {
  h.requirePlatformAdmin.mockReset().mockResolvedValue({ userId: "poc-1" });
  h.createFounderInvitation.mockReset().mockResolvedValue({ id: "fi-1", expiresAt: EXPIRES });
  h.findFounderInvitationById.mockReset().mockResolvedValue({ ...INVITE });
  h.revokeFounderInvitation.mockReset().mockResolvedValue(true);
  h.refreshFounderInvitationExpiry.mockReset().mockResolvedValue(true);
  h.listRecentFounderInvitations.mockReset().mockResolvedValue([]);
  h.sendEmail.mockReset().mockResolvedValue({ delivered: true });
  h.findUserByEmail.mockReset().mockResolvedValue(undefined);
});

/** Server Actions are directly addressable POSTs, so the /dev-admin page gate protects nothing here. */
describe("every action is platform-admin gated", () => {
  const cases: [string, () => Promise<unknown>][] = [
    ["createFounderInviteAction", () => createFounderInviteAction(form({ email: "a@b.com" }))],
    ["revokeFounderInviteAction", () => revokeFounderInviteAction("fi-1")],
    ["resendFounderInviteAction", () => resendFounderInviteAction("fi-1")],
    ["listFounderInvitesAction", () => listFounderInvitesAction()],
  ];

  it.each(cases)("%s calls requirePlatformAdmin", async (_name, invoke) => {
    await invoke();
    expect(h.requirePlatformAdmin).toHaveBeenCalled();
  });

  it.each(cases)("%s propagates the denial from a non-admin", async (_name, invoke) => {
    h.requirePlatformAdmin.mockRejectedValue(DENIED);
    await expect(invoke()).rejects.toThrow(DENIED);
  });

  it.each(cases)("%s writes nothing when denied", async (_name, invoke) => {
    h.requirePlatformAdmin.mockRejectedValue(DENIED);
    await invoke().catch(() => {});
    expect(h.createFounderInvitation).not.toHaveBeenCalled();
    expect(h.revokeFounderInvitation).not.toHaveBeenCalled();
    expect(h.refreshFounderInvitationExpiry).not.toHaveBeenCalled();
    expect(h.sendEmail).not.toHaveBeenCalled();
  });
});

describe("createFounderInviteAction", () => {
  it("records the issuing admin as the inviter", async () => {
    await createFounderInviteAction(form({ email: "founder@example.com" }));
    expect(h.createFounderInvitation.mock.calls[0][0].invitedByUserId).toBe("poc-1");
  });

  it("normalizes the email", async () => {
    await createFounderInviteAction(form({ email: "  Founder@Example.COM " }));
    expect(h.createFounderInvitation.mock.calls[0][0].email).toBe("founder@example.com");
  });

  it("rejects a malformed email before writing", async () => {
    const result = await createFounderInviteAction(form({ email: "nope" }));
    expect(result.success).toBe(false);
    expect(h.createFounderInvitation).not.toHaveBeenCalled();
  });

  it("carries optional name and suggested org through", async () => {
    await createFounderInviteAction(
      form({ email: "f@e.com", name: "Fran", suggestedOrgName: "Northwind" }),
    );
    expect(h.createFounderInvitation.mock.calls[0][0]).toMatchObject({
      name: "Fran",
      suggestedOrgName: "Northwind",
    });
  });

  it("stores blanks as null rather than empty strings", async () => {
    await createFounderInviteAction(form({ email: "f@e.com", name: "", suggestedOrgName: "" }));
    expect(h.createFounderInvitation.mock.calls[0][0]).toMatchObject({
      name: null,
      suggestedOrgName: null,
    });
  });

  it("emails the register link and returns it", async () => {
    const result = await createFounderInviteAction(form({ email: "founder@example.com" }));
    expect(h.sendEmail.mock.calls[0][0].to).toBe("founder@example.com");
    expect(h.sendEmail.mock.calls[0][0].text).toContain("https://app.test/register/fi-1");
    expect(result).toMatchObject({
      success: true,
      registerUrl: "https://app.test/register/fi-1",
      delivered: true,
    });
  });

  it("still succeeds when the email fails, so the link can be shared", async () => {
    h.sendEmail.mockResolvedValue({ delivered: false });
    const result = await createFounderInviteAction(form({ email: "founder@example.com" }));
    expect(result).toMatchObject({ success: true, delivered: false });
  });

  it("refuses an address that already has an account, and sends nothing", async () => {
    h.findUserByEmail.mockResolvedValue({ id: "u-1", name: "Fran", email: "founder@example.com" });
    const result = await createFounderInviteAction(form({ email: "founder@example.com" }));
    expect(result.success).toBe(false);
    expect(h.createFounderInvitation).not.toHaveBeenCalled();
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("does not email when the row could not be written", async () => {
    h.createFounderInvitation.mockRejectedValue(new Error("db down"));
    const result = await createFounderInviteAction(form({ email: "founder@example.com" }));
    expect(result.success).toBe(false);
    expect(h.sendEmail).not.toHaveBeenCalled();
  });
});

describe("revokeFounderInviteAction", () => {
  it("revokes a pending invitation", async () => {
    expect(await revokeFounderInviteAction("fi-1")).toEqual({ success: true });
  });

  it("reports a no-op when it was already used or revoked", async () => {
    h.revokeFounderInvitation.mockResolvedValue(false);
    expect((await revokeFounderInviteAction("fi-1")).success).toBe(false);
  });
});

describe("resendFounderInviteAction", () => {
  it("refuses an unknown invitation", async () => {
    h.findFounderInvitationById.mockResolvedValue(undefined);
    expect((await resendFounderInviteAction("fi-1")).success).toBe(false);
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it.each(["accepted", "revoked"])("refuses an invitation in status %s", async (status) => {
    h.findFounderInvitationById.mockResolvedValue({ ...INVITE, status });
    expect((await resendFounderInviteAction("fi-1")).success).toBe(false);
    expect(h.refreshFounderInvitationExpiry).not.toHaveBeenCalled();
  });

  it("extends the expiry and re-sends the same link", async () => {
    expect(await resendFounderInviteAction("fi-1")).toEqual({ success: true });
    expect(h.refreshFounderInvitationExpiry).toHaveBeenCalledWith("fi-1", expect.any(Date));
    expect(h.sendEmail.mock.calls[0][0].text).toContain("https://app.test/register/fi-1");
  });

  it("refuses to resend once the address has registered elsewhere", async () => {
    h.findUserByEmail.mockResolvedValue({ id: "u-1", name: "Fran", email: "founder@example.com" });
    expect((await resendFounderInviteAction("fi-1")).success).toBe(false);
    expect(h.refreshFounderInvitationExpiry).not.toHaveBeenCalled();
    expect(h.sendEmail).not.toHaveBeenCalled();
  });

  it("reports a send failure", async () => {
    h.sendEmail.mockResolvedValue({ delivered: false });
    expect((await resendFounderInviteAction("fi-1")).success).toBe(false);
  });
});

describe("listFounderInvitesAction", () => {
  it("flags a pending invitation past its expiry", async () => {
    h.listRecentFounderInvitations.mockResolvedValue([
      {
        id: "fi-old",
        email: "old@example.com",
        name: null,
        suggestedOrgName: null,
        status: "pending",
        expiresAt: new Date(Date.now() - 1000),
        createdAt: new Date(),
        organizationId: null,
        organizationName: null,
      },
    ]);
    const result = await listFounderInvitesAction();
    expect(result).toMatchObject({ success: true });
    expect(result.success && result.data[0].isExpired).toBe(true);
  });

  it("does not flag an accepted invitation as expired", async () => {
    h.listRecentFounderInvitations.mockResolvedValue([
      {
        id: "fi-done",
        email: "done@example.com",
        name: null,
        suggestedOrgName: null,
        status: "accepted",
        expiresAt: new Date(Date.now() - 1000),
        createdAt: new Date(),
        organizationId: "org-1",
        organizationName: "Northwind",
      },
    ]);
    const result = await listFounderInvitesAction();
    expect(result.success && result.data[0]).toMatchObject({
      isExpired: false,
      organizationName: "Northwind",
    });
  });
});
