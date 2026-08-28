"use client";

import { useRef, useState } from "react";
import { inviteMemberAction, type InviteMemberSuccess } from "@/app/actions/org/members";

export function InviteMemberForm({ onInvited }: { onInvited?: () => void } = {}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState<InviteMemberSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSent(null);

    const result = await inviteMemberAction(new FormData(event.currentTarget));
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setSent(result);
    formRef.current?.reset();
    onInvited?.();
  }

  return (
    <>
      <form className="form" ref={formRef} onSubmit={invite}>
        <div className="field">
          <label htmlFor="invite-member-email">Teammate email</label>
          <input
            id="invite-member-email"
            name="email"
            className="input"
            type="email"
            autoComplete="off"
            required
          />
          <span className="field-foot">
            <span>They&apos;ll join as a member and can view roles and candidates.</span>
          </span>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Sending…" : "Send invitation"}
          </button>
        </div>
      </form>

      {sent && (
        <div className="panel" style={{ marginTop: "var(--space-6)" }} role="status">
          <p style={{ marginBottom: "var(--space-2)" }}>
            {sent.delivered ? (
              <>
                Invitation sent to <strong>{sent.email}</strong>.
              </>
            ) : (
              <>
                Invitation created for <strong>{sent.email}</strong>, but the email
                couldn&apos;t be sent. Share this link with them directly.
              </>
            )}
          </p>
          <code className="num" style={{ wordBreak: "break-all" }}>
            {sent.acceptUrl}
          </code>
        </div>
      )}
    </>
  );
}
