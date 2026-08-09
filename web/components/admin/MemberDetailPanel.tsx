"use client";

import { useState, useTransition } from "react";
import { type MemberSummary, setMemberRoleAction, setPlatformRoleAction } from "@/app/actions/admin/pocActions";
import { OrgRole } from "@/lib/auth/permissions";

type Tab = "overview" | "manage";
type Status = { ok: boolean; text: string } | null;

const FAILED = "That didn't go through. Reload and try again.";

const ROLE_LABEL: Record<OrgRole, string> = {
  [OrgRole.Owner]: "Owner",
  [OrgRole.Member]: "Member",
};

export function MemberDetailPanel({
  member,
  org,
  viewerId,
  onPatch,
}: {
  member: MemberSummary;
  org: { id: string; name: string };
  viewerId: string;
  onPatch: (changes: Partial<MemberSummary>) => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <div className="admin-user-detail">
      <header className="admin-user-detail-head">
        <span className="kicker">Selected member</span>
        <h3 className="admin-poc-heading">{member.name}</h3>
      </header>

      <div className="tabs" role="tablist" aria-label="Member detail">
        {(
          [
            ["overview", "Overview"],
            ["manage", "Manage roles"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={`tab ${tab === value ? "tab--active" : ""}`}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="admin-form">
          <Row label="Name" value={member.name} />
          <Row label="Email" value={member.email} />
          <Row label="Joined" value={member.joinedAt} />
          <Row label={`Role in ${org.name}`} value={ROLE_LABEL[member.role]} />
          <div className="field">
            <span className="field-label">Platform status</span>
            {member.isPlatformAdmin ? (
              <p>
                <span className="status-pill">Platform admin</span>
              </p>
            ) : (
              <p>Standard user</p>
            )}
          </div>
        </div>
      ) : (
        <div className="admin-form">
          <OrgRoleControl
            orgId={org.id}
            orgName={org.name}
            userId={member.id}
            currentRole={member.role}
            onSaved={(role) => onPatch({ role })}
          />
          <PlatformRoleControl
            userId={member.id}
            isPlatformAdmin={member.isPlatformAdmin}
            isSelf={member.id === viewerId}
            onSaved={(isPlatformAdmin) => onPatch({ isPlatformAdmin })}
          />
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <p>{value}</p>
    </div>
  );
}

function OrgRoleControl({
  orgId,
  orgName,
  userId,
  currentRole,
  onSaved,
}: {
  orgId: string;
  orgName: string;
  userId: string;
  currentRole: OrgRole;
  onSaved: (role: OrgRole) => void;
}) {
  const [role, setRole] = useState<OrgRole>(currentRole);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>(null);

  function save() {
    setStatus(null);
    startTransition(async () => {
      try {
        const res = await setMemberRoleAction(orgId, userId, role);
        if (res.success) {
          setStatus({ ok: true, text: "Saved." });
          onSaved(role);
        } else {
          setStatus({ ok: false, text: res.error });
        }
      } catch {
        // A throw here (denied gate / network) would otherwise surface at the
        // root error boundary and unmount the console, losing all its state.
        setStatus({ ok: false, text: FAILED });
      }
    });
  }

  return (
    <div className="field admin-role-row">
      <span className="field-label">Role in {orgName}</span>
      <div className="admin-actions">
        <select
          className="input admin-role-select"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as OrgRole);
            setStatus(null);
          }}
          aria-label={`Role in ${orgName}`}
        >
          <option value={OrgRole.Owner}>{ROLE_LABEL[OrgRole.Owner]}</option>
          <option value={OrgRole.Member}>{ROLE_LABEL[OrgRole.Member]}</option>
        </select>
        <button
          type="button"
          className="btn btn--primary btn--compact"
          onClick={save}
          disabled={pending || role === currentRole}
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {status ? (
          <span className={`admin-status ${status.ok ? "is-ok" : "is-error"}`} role="status">
            {status.text}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function PlatformRoleControl({
  userId,
  isPlatformAdmin,
  isSelf,
  onSaved,
}: {
  userId: string;
  isPlatformAdmin: boolean;
  isSelf: boolean;
  onSaved: (isPlatformAdmin: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<Status>(null);
  const blocked = isPlatformAdmin && isSelf;

  function toggle() {
    setStatus(null);
    startTransition(async () => {
      const grant = !isPlatformAdmin;
      try {
        const res = await setPlatformRoleAction(userId, grant);
        if (res.success) {
          setStatus({ ok: true, text: "Saved." });
          onSaved(grant);
        } else {
          setStatus({ ok: false, text: res.error });
        }
      } catch {
        setStatus({ ok: false, text: FAILED });
      }
    });
  }

  return (
    <div className="field admin-role-row">
      <span className="field-label">Platform admin (POC)</span>
      <div className="admin-actions">
        <button
          type="button"
          className={`btn btn--compact ${isPlatformAdmin ? "btn--outline" : "btn--primary"}`}
          onClick={toggle}
          disabled={pending || blocked}
          title={blocked ? "You can't revoke your own platform admin access here." : undefined}
        >
          {pending ? "Saving…" : isPlatformAdmin ? "Revoke platform admin" : "Grant platform admin"}
        </button>
        {status ? (
          <span className={`admin-status ${status.ok ? "is-ok" : "is-error"}`} role="status">
            {status.text}
          </span>
        ) : null}
      </div>
      <p className="admin-hint admin-role-note">Platform admin applies everywhere, not just this org.</p>
    </div>
  );
}
