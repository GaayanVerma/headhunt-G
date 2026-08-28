"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  cancelInvitationAction,
  removeMemberAction,
  resendInvitationAction,
  updateMemberRoleAction,
} from "@/app/actions/org/members";
import { InviteMemberForm } from "@/components/settings/InviteMemberForm";
import { Avatar } from "@/components/ui/Avatar";
import { hasPermission, OrgRole, Permission } from "@/lib/auth/permissions";

export interface MemberItem {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: OrgRole;
  isPlatformAdmin: boolean;
  joinedAt: string;
}

export interface InvitationItem {
  id: string;
  email: string;
  inviterName: string;
  expiresAt: string;
}

/** Inline confirm — never `window.confirm`, which blocks the whole browser. */
function ConfirmRemove({
  name,
  busy,
  onConfirm,
  onCancel,
}: {
  name: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <span className="member-confirm">
      <span className="muted">Remove {name}?</span>
      <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={onConfirm}>
        {busy ? "Removing…" : "Yes, remove"}
      </button>
      <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={onCancel}>
        Cancel
      </button>
    </span>
  );
}

export function MembersPanel({
  viewerId,
  permissions,
  members,
  invitations,
}: {
  viewerId: string;
  permissions: readonly Permission[];
  members: MemberItem[];
  invitations: InvitationItem[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const canInvite = hasPermission(permissions, Permission.MemberInvite);
  const canRemove = hasPermission(permissions, Permission.MemberRemove);
  const canChangeRole = hasPermission(permissions, Permission.MemberRoleUpdate);
  const ownerCount = members.filter((m) => m.role === OrgRole.Owner).length;

  /** Runs one action, surfaces its error, and refreshes on success. */
  function run(key: string, action: () => Promise<{ success: boolean; error?: string }>) {
    setError(null);
    setPendingId(key);
    startTransition(async () => {
      const result = await action();
      setPendingId(null);
      if (!result.success) {
        setError(result.error ?? "That didn't work. Please try again.");
        return;
      }
      setConfirming(null);
      router.refresh();
    });
  }

  return (
    <div className="settings-stack">
      {canInvite ? (
        <section className="panel settings-section">
          <h2 className="settings-section-title">Invite a teammate</h2>
          <InviteMemberForm onInvited={() => router.refresh()} />
        </section>
      ) : null}

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="panel settings-section">
        <h2 className="settings-section-title">
          Members <span className="muted">({members.length})</span>
        </h2>
        <ul className="member-list">
          {members.map((member) => {
            const isSelf = member.userId === viewerId;
            // Losing the only owner strips the org of invites, rename and member management.
            const isLastOwner = member.role === OrgRole.Owner && ownerCount <= 1;
            const busy = pendingId === member.userId;

            return (
              <li key={member.userId} className="member-row">
                <Avatar name={member.name} src={member.image} size={36} />
                <span className="member-identity">
                  <span className="member-name">
                    {member.name}
                    {isSelf ? <span className="muted"> (you)</span> : null}
                  </span>
                  <span className="muted">{member.email}</span>
                </span>
                {member.isPlatformAdmin ? (
                  <span className="status-pill">Platform admin</span>
                ) : null}
                <span className="muted member-joined">Joined {member.joinedAt}</span>

                {canChangeRole && !isSelf ? (
                  <select
                    className="input member-role"
                    aria-label={`Role for ${member.name}`}
                    value={member.role}
                    disabled={busy || isLastOwner}
                    onChange={(e) =>
                      run(member.userId, () =>
                        updateMemberRoleAction(member.userId, e.target.value),
                      )
                    }
                  >
                    <option value={OrgRole.Owner}>Owner</option>
                    <option value={OrgRole.Member}>Member</option>
                  </select>
                ) : (
                  <span className="status-pill">
                    {member.role === OrgRole.Owner ? "Owner" : "Member"}
                  </span>
                )}

                {canRemove && !isSelf && !isLastOwner ? (
                  confirming === member.userId ? (
                    <ConfirmRemove
                      name={member.name}
                      busy={busy}
                      onConfirm={() => run(member.userId, () => removeMemberAction(member.userId))}
                      onCancel={() => setConfirming(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setConfirming(member.userId)}
                    >
                      Remove
                    </button>
                  )
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      {canInvite ? (
        <section className="panel settings-section">
          <h2 className="settings-section-title">
            Pending invitations <span className="muted">({invitations.length})</span>
          </h2>
          {invitations.length === 0 ? (
            <p className="muted">No invitations are waiting to be accepted.</p>
          ) : (
            <ul className="member-list">
              {invitations.map((invite) => {
                const busy = pendingId === invite.id;
                return (
                  <li key={invite.id} className="member-row">
                    <span className="member-identity">
                      <span className="member-name">{invite.email}</span>
                      <span className="muted">
                        Invited by {invite.inviterName} · expires {invite.expiresAt}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy}
                      onClick={() => run(invite.id, () => resendInvitationAction(invite.id))}
                    >
                      {busy ? "Working…" : "Resend"}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={busy}
                      onClick={() => run(invite.id, () => cancelInvitationAction(invite.id))}
                    >
                      Cancel
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
