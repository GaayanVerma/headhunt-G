"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import {
  createFounderInviteAction,
  type FounderInviteSummary,
  resendFounderInviteAction,
  revokeFounderInviteAction,
} from "@/app/actions/admin/founderInvites";

/** Shown when an action throws rather than returns — usually the platform-admin gate or the session. */
const GATE_LOST = "That didn't go through. Reload the page and try again.";

type Sent = { email: string; registerUrl: string; delivered: boolean };

function statusLabel(invite: FounderInviteSummary): string {
  if (invite.status === "revoked") return "Revoked";
  if (invite.status === "accepted") {
    return invite.organizationName ? `Created ${invite.organizationName}` : "Registered";
  }
  return invite.isExpired ? "Expired" : `Pending · expires ${invite.expiresAt}`;
}

/** Invite a founder by email; they set their own password, so the POC never handles one. */
export function FounderInvitePanel({ invites }: { invites: FounderInviteSummary[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSent(null);
    try {
      const result = await createFounderInviteAction(new FormData(event.currentTarget));
      if (!result.success) {
        setError(result.error);
        return;
      }
      setSent({
        email: result.email,
        registerUrl: result.registerUrl,
        delivered: result.delivered,
      });
      formRef.current?.reset();
      router.refresh();
    } catch {
      setError(GATE_LOST);
    } finally {
      setBusy(false);
    }
  }

  function act(id: string, action: () => Promise<{ success: boolean; error?: string }>) {
    setError(null);
    setPendingId(id);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.success) setError(result.error ?? GATE_LOST);
        else router.refresh();
      } catch {
        setError(GATE_LOST);
      } finally {
        setPendingId(null);
      }
    });
  }

  return (
    <section className="admin-poc-section">
      <h2 className="admin-poc-heading">Register an organization</h2>
      <p className="muted" style={{ maxWidth: "56ch" }}>
        Invite a founder by email. They set their own password, then name their
        organization and become its owner.
      </p>

      <form className="form" ref={formRef} onSubmit={create} style={{ marginTop: "var(--space-5)" }}>
        <div className="field">
          <label htmlFor="founder-invite-email">Founder email</label>
          <input
            id="founder-invite-email"
            name="email"
            className="input"
            type="email"
            autoComplete="off"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="founder-invite-name">Their name (optional)</label>
          <input id="founder-invite-name" name="name" className="input" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="founder-invite-org">Suggested organization name (optional)</label>
          <input
            id="founder-invite-org"
            name="suggestedOrgName"
            className="input"
            maxLength={200}
          />
          <span className="field-foot">
            <span>Pre-fills the field they see. They can change it.</span>
          </span>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Sending…" : "Send register link"}
          </button>
        </div>
      </form>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      {sent ? (
        <div className="panel" style={{ marginTop: "var(--space-5)" }} role="status">
          <p style={{ marginBottom: "var(--space-2)" }}>
            {sent.delivered ? (
              <>
                Register link sent to <strong>{sent.email}</strong>.
              </>
            ) : (
              <>
                Invitation created for <strong>{sent.email}</strong>, but the email
                couldn&apos;t be sent. Share this link directly.
              </>
            )}
          </p>
          <code className="num" style={{ wordBreak: "break-all" }}>
            {sent.registerUrl}
          </code>
        </div>
      ) : null}

      <h3 className="settings-section-title" style={{ marginTop: "var(--space-8)" }}>
        Recent invitations
      </h3>
      {invites.length === 0 ? (
        <p className="muted admin-search-hint">No organizations have been invited yet.</p>
      ) : (
        <ul className="member-list">
          {invites.map((invite) => {
            const isPending = invite.status === "pending" && !invite.isExpired;
            const rowBusy = pendingId === invite.id;
            return (
              <li key={invite.id} className="member-row">
                <span className="member-identity">
                  <span className="member-name">{invite.email}</span>
                  <span className="muted">
                    {invite.suggestedOrgName ? `${invite.suggestedOrgName} · ` : ""}
                    {statusLabel(invite)}
                  </span>
                </span>
                {isPending ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={rowBusy}
                      onClick={() => act(invite.id, () => resendFounderInviteAction(invite.id))}
                    >
                      {rowBusy ? "Working…" : "Resend"}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={rowBusy}
                      onClick={() => act(invite.id, () => revokeFounderInviteAction(invite.id))}
                    >
                      Revoke
                    </button>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
