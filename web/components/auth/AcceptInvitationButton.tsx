"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

/** For an invitee who is already signed in as the invited user. */
export function AcceptInvitationButton({ invitationId }: { invitationId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    const res = await authClient.organization.acceptInvitation({ invitationId });
    if (res.error || !res.data) {
      setError(res.error?.message ?? "Couldn't accept this invitation.");
      setBusy(false);
      return;
    }
    const orgId = res.data.invitation?.organizationId;
    if (orgId) await authClient.organization.setActive({ organizationId: orgId });
    window.location.href = "/roles";
  }

  return (
    <div className="form-actions">
      <button type="button" className="btn btn--primary" onClick={accept} disabled={busy}>
        {busy ? "Joining…" : "Accept invitation"}
      </button>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
