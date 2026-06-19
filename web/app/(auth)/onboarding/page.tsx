"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const card: CSSProperties = { maxWidth: "28rem", margin: "var(--space-8) auto" };

function slugify(value: string): string {
  return (
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) ||
    "org"
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 7)}`;
    const res = await authClient.organization.create({
      name: name.trim() || "My organization",
      slug,
    });
    if (res.error || !res.data) {
      setError(res.error?.message ?? "Could not create the organization.");
      setBusy(false);
      return;
    }
    await authClient.organization.setActive({ organizationId: res.data.id });
    router.push("/roles");
    router.refresh();
  }

  return (
    <div className="panel" style={card}>
      <span className="page-eyebrow">Welcome</span>
      <h1 className="page-title">Name your organization</h1>
      <p className="page-lede">
        Everything you screen — roles, candidates, evaluations — lives under this
        organization. You can invite teammates later.
      </p>
      <form className="form" onSubmit={onSubmit} style={{ marginTop: "var(--space-6)" }}>
        <div className="field">
          <label htmlFor="orgName">Organization name</label>
          <input id="orgName" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Talent" required />
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Creating…" : "Create organization"}
          </button>
        </div>
      </form>
    </div>
  );
}
