"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const card: CSSProperties = { maxWidth: "28rem", margin: "var(--space-8) auto" };

export default function AcceptInvitationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    const res = await authClient.organization.acceptInvitation({
      invitationId: params.id,
    });
    if (res.error || !res.data) {
      setError(
        res.error?.message ??
          "Could not accept this invitation. Sign in first, then open the link again.",
      );
      setBusy(false);
      return;
    }
    const orgId = res.data.invitation?.organizationId;
    if (orgId) await authClient.organization.setActive({ organizationId: orgId });
    router.push("/roles");
    router.refresh();
  }

  return (
    <div className="panel" style={card}>
      <span className="page-eyebrow">Invitation</span>
      <h1 className="page-title">Join the organization</h1>
      <p className="page-lede">Accept to start collaborating on this team&apos;s roles.</p>
      {error && (
        <p className="field-error" role="alert" style={{ marginTop: "var(--space-4)" }}>
          {error} <Link href="/login" style={{ textDecoration: "underline" }}>Sign in</Link>
        </p>
      )}
      <div className="form-actions" style={{ marginTop: "var(--space-6)" }}>
        <button type="button" className="btn btn--primary" onClick={accept} disabled={busy}>
          {busy ? "Accepting…" : "Accept invitation"}
        </button>
      </div>
    </div>
  );
}
