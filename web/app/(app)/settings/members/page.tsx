"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function MembersPage() {
  const [email, setEmail] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setLink(null);
    const res = await authClient.organization.inviteMember({ email, role: "member" });
    if (res.error || !res.data) {
      setError(res.error?.message ?? "Could not create the invitation.");
      setBusy(false);
      return;
    }
    setLink(`${window.location.origin}/accept-invitation/${res.data.id}`);
    setBusy(false);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Settings</span>
          <h1 className="page-title">Team</h1>
          <p className="page-lede">
            Invite a teammate to your organization. Share the generated link — they
            sign in and accept to join.
          </p>
        </div>
      </div>
      <form className="form" onSubmit={invite}>
        <div className="field">
          <label htmlFor="email">Teammate email</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Creating…" : "Create invite link"}
          </button>
        </div>
      </form>
      {link && (
        <div className="panel" style={{ marginTop: "var(--space-6)" }}>
          <p className="muted" style={{ marginBottom: "var(--space-2)" }}>Invite link</p>
          <code className="num" style={{ wordBreak: "break-all" }}>{link}</code>
        </div>
      )}
    </>
  );
}
