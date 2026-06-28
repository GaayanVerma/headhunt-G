"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AvatarUpload } from "@/components/account/AvatarUpload";
import { authClient } from "@/lib/auth-client";

type Status = { ok: boolean; text: string } | null;

const MIN_PASSWORD = 8;

function SaveRow({ busy, status, label }: { busy: boolean; status: Status; label: string }) {
  return (
    <div className="form-actions">
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? "Saving…" : label}
      </button>
      {status ? (
        <span className={`admin-status ${status.ok ? "is-ok" : "is-error"}`} role="status">
          {status.text}
        </span>
      ) : null}
    </div>
  );
}

function NameSection({ initialName, email, image, onSaved }: {
  initialName: string;
  email: string;
  image: string | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const trimmed = name.trim();
    if (!trimmed) return setStatus({ ok: false, text: "Name can’t be empty." });
    setBusy(true);
    const res = await authClient.updateUser({ name: trimmed });
    setBusy(false);
    if (res.error) return setStatus({ ok: false, text: res.error.message ?? "Couldn’t save." });
    setStatus({ ok: true, text: "Saved." });
    onSaved();
  }

  return (
    <section className="panel settings-section">
      <h2 className="settings-section-title">Profile</h2>
      <form className="form" onSubmit={save}>
        <AvatarUpload name={name} image={image} />
        <div className="field">
          <label htmlFor="display-name">Display name</label>
          <input id="display-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className="input" value={email} readOnly disabled />
          <span className="field-foot">
            <span>Email changes aren’t available yet.</span>
          </span>
        </div>
        <SaveRow busy={busy} status={status} label="Save profile" />
      </form>
    </section>
  );
}

function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (next.length < MIN_PASSWORD) {
      return setStatus({ ok: false, text: `New password must be at least ${MIN_PASSWORD} characters.` });
    }
    if (next !== confirm) return setStatus({ ok: false, text: "New passwords don’t match." });
    setBusy(true);
    const res = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (res.error) {
      return setStatus({ ok: false, text: res.error.message ?? "Couldn’t change password." });
    }
    setStatus({ ok: true, text: "Password updated." });
    setCurrent("");
    setNext("");
    setConfirm("");
  }

  return (
    <section className="panel settings-section">
      <h2 className="settings-section-title">Password</h2>
      <form className="form" onSubmit={save}>
        <div className="field">
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" className="input" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="new-password">New password</label>
          <input id="new-password" className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <SaveRow busy={busy} status={status} label="Update password" />
      </form>
    </section>
  );
}

function OrgSection({ org, onSaved }: {
  org: { id: string; name: string; canEdit: boolean };
  onSaved: () => void;
}) {
  const [name, setName] = useState(org.name);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const trimmed = name.trim();
    if (!trimmed) return setStatus({ ok: false, text: "Startup name can’t be empty." });
    setBusy(true);
    const res = await authClient.organization.update({
      data: { name: trimmed },
      organizationId: org.id,
    });
    setBusy(false);
    if (res.error) return setStatus({ ok: false, text: res.error.message ?? "Couldn’t save." });
    setStatus({ ok: true, text: "Saved." });
    onSaved();
  }

  return (
    <section className="panel settings-section">
      <h2 className="settings-section-title">Startup</h2>
      <form className="form" onSubmit={save}>
        <div className="field">
          <label htmlFor="org-name">Startup name</label>
          <input id="org-name" className="input" value={name} onChange={(e) => setName(e.target.value)} disabled={!org.canEdit} />
          {!org.canEdit ? (
            <span className="field-foot">
              <span>Only an owner or admin can rename the startup.</span>
            </span>
          ) : null}
        </div>
        {org.canEdit ? <SaveRow busy={busy} status={status} label="Save startup" /> : null}
      </form>
    </section>
  );
}

interface AccountSettingsFormProps {
  user: { name: string; email: string; image: string | null };
  org: { id: string; name: string; canEdit: boolean } | null;
}

export function AccountSettingsForm({ user, org }: AccountSettingsFormProps) {
  const router = useRouter();
  const refresh = () => router.refresh();
  return (
    <div className="settings-stack">
      <NameSection initialName={user.name} email={user.email} image={user.image} onSaved={refresh} />
      <PasswordSection />
      {org ? <OrgSection org={org} onSaved={refresh} /> : null}
    </div>
  );
}
