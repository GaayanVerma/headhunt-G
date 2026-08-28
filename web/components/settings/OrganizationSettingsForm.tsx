"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

interface Org {
  id: string;
  name: string;
  slug: string;
  memberCount: number;
  createdAt: string;
}

type Status = { ok: boolean; text: string } | null;

export function OrganizationSettingsForm({ org }: { org: Org }) {
  const router = useRouter();
  const [name, setName] = useState(org.name);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setStatus(null);
    const trimmed = name.trim();
    if (!trimmed) return setStatus({ ok: false, text: "Name can’t be empty." });

    setBusy(true);
    const res = await authClient.organization.update({
      data: { name: trimmed },
      organizationId: org.id,
    });
    setBusy(false);
    if (res.error) {
      return setStatus({ ok: false, text: res.error.message ?? "Couldn’t save." });
    }
    setStatus({ ok: true, text: "Saved." });
    router.refresh();
  }

  return (
    <div className="settings-stack">
      <section className="panel settings-section">
        <h2 className="settings-section-title">Details</h2>
        <form className="form" onSubmit={save}>
          <div className="field">
            <label htmlFor="org-name">Organization name</label>
            <input
              id="org-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="field">
            <label htmlFor="org-slug">Identifier</label>
            <input id="org-slug" className="input" value={org.slug} readOnly disabled />
            <span className="field-foot">
              <span>Fixed when the organization was created.</span>
            </span>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Saving…" : "Save organization"}
            </button>
            {status ? (
              <span
                className={`admin-status ${status.ok ? "is-ok" : "is-error"}`}
                role="status"
              >
                {status.text}
              </span>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel settings-section">
        <h2 className="settings-section-title">Summary</h2>
        <dl className="settings-facts">
          <div>
            <dt className="muted">Members</dt>
            <dd>{org.memberCount}</dd>
          </div>
          <div>
            <dt className="muted">Created</dt>
            <dd>{org.createdAt}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
