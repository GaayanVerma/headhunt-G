/** Pure email bodies — no I/O, so copy and markup are unit tested directly. Always html + text. */

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

/** Org and inviter names are user-supplied and reach an inbox verbatim — escape like any page value. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const BRAND = "HeadHunt Fidelity";

/** Shared shell: inline styles only — email clients strip <style> blocks. */
function layout(opts: { heading: string; bodyHtml: string; ctaLabel: string; ctaUrl: string }): string {
  return `<div style="margin:0;padding:24px;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;padding:32px;">
    <p style="margin:0 0 24px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#78716c;">${BRAND}</p>
    <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#1c1917;">${opts.heading}</h1>
    ${opts.bodyHtml}
    <p style="margin:28px 0 0;">
      <a href="${opts.ctaUrl}" style="display:inline-block;background:#1c1917;color:#ffffff;text-decoration:none;padding:12px 20px;font-size:15px;">${opts.ctaLabel}</a>
    </p>
    <p style="margin:24px 0 0;font-size:13px;color:#78716c;line-height:1.5;">
      If the button doesn't work, paste this into your browser:<br />
      <span style="color:#44403c;word-break:break-all;">${opts.ctaUrl}</span>
    </p>
  </div>
</div>`;
}

/** Invitation to join an organization that already exists. */
export function memberInvitationEmail(input: {
  orgName: string;
  inviterName: string;
  acceptUrl: string;
  expiresAt: Date;
}): EmailContent {
  const org = escapeHtml(input.orgName);
  const inviter = escapeHtml(input.inviterName);
  const expires = dateFmt.format(input.expiresAt);

  return {
    subject: `${input.inviterName} invited you to ${input.orgName} on ${BRAND}`,
    html: layout({
      heading: `Join ${org} on ${BRAND}`,
      ctaLabel: "Accept invitation",
      ctaUrl: input.acceptUrl,
      bodyHtml: `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#44403c;">
        ${inviter} has invited you to join <strong>${org}</strong> — where the team reviews
        open roles and the candidates screened against them.
      </p>
      <p style="margin:0;font-size:15px;line-height:1.6;color:#44403c;">
        You'll set a password on the next screen. This invitation expires on ${expires}.
      </p>`,
    }),
    text: [
      `Join ${input.orgName} on ${BRAND}`,
      "",
      `${input.inviterName} has invited you to join ${input.orgName} — where the team reviews`,
      "open roles and the candidates screened against them.",
      "",
      "Accept the invitation and set your password:",
      input.acceptUrl,
      "",
      `This invitation expires on ${expires}.`,
    ].join("\n"),
  };
}

/** POC-issued invitation to register and stand up a brand-new organization. */
export function founderInvitationEmail(input: {
  registerUrl: string;
  inviteeName?: string | null;
  suggestedOrgName?: string | null;
  expiresAt: Date;
}): EmailContent {
  const greeting = input.inviteeName ? `Hi ${escapeHtml(input.inviteeName)} — you're` : "You're";
  const greetingText = input.inviteeName ? `Hi ${input.inviteeName} — you're` : "You're";
  const orgLine = input.suggestedOrgName
    ? ` You'll be set up as the owner of <strong>${escapeHtml(input.suggestedOrgName)}</strong>.`
    : "";
  const orgLineText = input.suggestedOrgName
    ? ` You'll be set up as the owner of ${input.suggestedOrgName}.`
    : "";
  const expires = dateFmt.format(input.expiresAt);

  return {
    subject: `Set up your organization on ${BRAND}`,
    html: layout({
      heading: `Set up your organization`,
      ctaLabel: "Create your account",
      ctaUrl: input.registerUrl,
      bodyHtml: `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#44403c;">
        ${greeting} invited to ${BRAND}, founder-facing candidate intelligence.${orgLine}
      </p>
      <p style="margin:0;font-size:15px;line-height:1.6;color:#44403c;">
        Set a password, name your organization, and invite your team. This link expires on ${expires}.
      </p>`,
    }),
    text: [
      "Set up your organization",
      "",
      `${greetingText} invited to ${BRAND}, founder-facing candidate intelligence.${orgLineText}`,
      "",
      "Create your account:",
      input.registerUrl,
      "",
      `Set a password, name your organization, and invite your team.`,
      `This link expires on ${expires}.`,
    ].join("\n"),
  };
}
