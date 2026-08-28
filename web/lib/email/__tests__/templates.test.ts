import { describe, expect, it } from "vitest";
import { founderInvitationEmail, memberInvitationEmail } from "../templates";

const EXPIRES = new Date("2026-09-01T12:00:00Z");

describe("memberInvitationEmail", () => {
  const base = {
    orgName: "Acme Talent",
    inviterName: "Dana Reed",
    acceptUrl: "https://app.example.com/accept-invitation/inv-123",
    expiresAt: EXPIRES,
  };

  it("names the inviter and the org in the subject", () => {
    expect(memberInvitationEmail(base).subject).toBe(
      "Dana Reed invited you to Acme Talent on HeadHunt Fidelity",
    );
  });

  it("carries the accept link in both html and text", () => {
    const mail = memberInvitationEmail(base);
    expect(mail.html).toContain(base.acceptUrl);
    expect(mail.text).toContain(base.acceptUrl);
  });

  it("states the expiry date", () => {
    const mail = memberInvitationEmail(base);
    expect(mail.html).toContain("1 Sept 2026");
    expect(mail.text).toContain("1 Sept 2026");
  });

  it("escapes html in org and inviter names", () => {
    const mail = memberInvitationEmail({
      ...base,
      orgName: '<script>alert("x")</script>',
      inviterName: "Bob & Co",
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("Bob &amp; Co");
  });

  it("leaves the plaintext part unescaped", () => {
    const mail = memberInvitationEmail({ ...base, inviterName: "Bob & Co" });
    expect(mail.text).toContain("Bob & Co");
  });
});

describe("founderInvitationEmail", () => {
  const base = {
    registerUrl: "https://app.example.com/register/tok-abc",
    expiresAt: EXPIRES,
  };

  it("carries the register link in both parts", () => {
    const mail = founderInvitationEmail(base);
    expect(mail.html).toContain(base.registerUrl);
    expect(mail.text).toContain(base.registerUrl);
  });

  it("greets by name when one is known", () => {
    const mail = founderInvitationEmail({ ...base, inviteeName: "Priya" });
    expect(mail.html).toContain("Hi Priya");
    expect(mail.text).toContain("Hi Priya");
  });

  it("omits the greeting when no name is known", () => {
    const mail = founderInvitationEmail({ ...base, inviteeName: null });
    expect(mail.html).not.toContain("Hi ");
    expect(mail.text).toContain("You're invited");
  });

  it("mentions the suggested org name when given", () => {
    const mail = founderInvitationEmail({ ...base, suggestedOrgName: "Northwind" });
    expect(mail.html).toContain("Northwind");
    expect(mail.text).toContain("Northwind");
  });

  it("escapes html in the name and suggested org", () => {
    const mail = founderInvitationEmail({
      ...base,
      inviteeName: "<b>x</b>",
      suggestedOrgName: "A & B",
    });
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.html).toContain("A &amp; B");
  });
});
