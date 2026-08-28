"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

function slugify(value: string): string {
  return (
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) ||
    "org"
  );
}

export function OnboardingForm({ suggestedName = "" }: { suggestedName?: string }) {
  const [name, setName] = useState(suggestedName);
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
    // Hard navigation so the server sees the new active-org session immediately.
    window.location.href = "/roles";
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="orgName">Organization name</label>
        <input
          id="orgName"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Acme Talent"
          required
        />
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Creating…" : "Create organization"}
        </button>
      </div>
    </form>
  );
}
