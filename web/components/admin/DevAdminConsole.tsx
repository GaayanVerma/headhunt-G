"use client";

import { useRef, useState, useTransition } from "react";
import {
  type MemberSummary,
  type OrgDetail,
  type OrgSummary,
  openOrganizationAction,
  searchOrganizationsAction,
  searchOrgMembersAction,
} from "@/app/actions/admin/pocActions";
import { exitOrgAction, switchOrgAction } from "@/app/actions/switchOrg";
import { type FounderInviteSummary } from "@/app/actions/admin/founderInvites";
import { FounderInvitePanel } from "@/components/admin/FounderInvitePanel";
import { MemberDetailPanel } from "@/components/admin/MemberDetailPanel";

/** Shown when an action throws rather than returning — in practice, the caller
 *  is no longer a platform admin (or the session ended). */
const GATE_LOST = "That didn't go through. Reload the page and try again.";

export interface HomeOrg {
  id: string;
  name: string;
  slug: string;
}

export function DevAdminConsole({
  viewerId,
  activeOrg,
  homeOrgs,
  founderInvites,
}: {
  viewerId: string;
  activeOrg: { id: string; name: string } | null;
  homeOrgs: HomeOrg[];
  founderInvites: FounderInviteSummary[];
}) {
  const [orgQuery, setOrgQuery] = useState("");
  const [orgs, setOrgs] = useState<OrgSummary[] | null>(null);
  const [orgsBusy, setOrgsBusy] = useState(false);

  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [orgBusy, setOrgBusy] = useState(false);

  const [memberQuery, setMemberQuery] = useState("");
  const [members, setMembers] = useState<MemberSummary[] | null>(null);
  const [membersBusy, setMembersBusy] = useState(false);
  const [selected, setSelected] = useState<MemberSummary | null>(null);

  const [tab, setTab] = useState<"orgs" | "register">("orgs");

  const [error, setError] = useState<string | null>(null);
  const [mimicking, startMimic] = useTransition();
  const [leaving, startLeave] = useTransition();
  const switching = mimicking || leaving;

  const isMimicking = activeOrg !== null && !homeOrgs.some((o) => o.id === activeOrg.id);
  const returnTargets = homeOrgs.filter((o) => o.id !== activeOrg?.id);

  // Searches are fired from keystroke-paced submits; only the newest result may
  // win, or a slow earlier query can overwrite a fast later one.
  const orgSeq = useRef(0);
  const memberSeq = useRef(0);

  async function runOrgSearch(event: React.FormEvent) {
    event.preventDefault();
    const query = orgQuery.trim();
    if (!query) return;
    const seq = ++orgSeq.current;
    setError(null);
    setOrgsBusy(true);
    try {
      const res = await searchOrganizationsAction(query);
      if (seq !== orgSeq.current) return;
      if (res.success) setOrgs(res.data);
      else setError(res.error);
    } catch {
      // The action can *throw* rather than return — requirePlatformAdmin()
      // denies by throwing. Without this the busy flag below would stick and
      // the button would stay disabled for the rest of the session.
      if (seq === orgSeq.current) setError(GATE_LOST);
    } finally {
      if (seq === orgSeq.current) setOrgsBusy(false);
    }
  }

  async function openOrg(id: string) {
    setError(null);
    setOrgBusy(true);
    try {
      const res = await openOrganizationAction(id);
      if (!res.success) {
        setError(res.error);
        return;
      }
      resetMemberState();
      setOrg(res.data);
    } catch {
      setError(GATE_LOST);
    } finally {
      setOrgBusy(false);
    }
  }

  /** Also invalidates any in-flight member search, so a response for the org we
   *  just left can't land under the org we just opened. */
  function resetMemberState() {
    memberSeq.current++;
    setMemberQuery("");
    setMembers(null);
    setSelected(null);
    setMembersBusy(false);
  }

  function closeOrg() {
    resetMemberState();
    setOrg(null);
    setError(null);
  }

  async function runMemberSearch(event: React.FormEvent) {
    event.preventDefault();
    if (!org) return;
    const query = memberQuery.trim();
    if (!query) return;
    const seq = ++memberSeq.current;
    setError(null);
    setMembersBusy(true);
    try {
      const res = await searchOrgMembersAction(org.id, query);
      if (seq !== memberSeq.current) return;
      if (res.success) {
        setMembers(res.data);
        setSelected(null); // the open panel may not be in the new results
      } else {
        setError(res.error);
      }
    } catch {
      if (seq === memberSeq.current) setError(GATE_LOST);
    } finally {
      if (seq === memberSeq.current) setMembersBusy(false);
    }
  }

  function patchMember(id: string, changes: Partial<MemberSummary>) {
    setMembers((rows) => rows?.map((row) => (row.id === id ? { ...row, ...changes } : row)) ?? rows);
    setSelected((current) => (current && current.id === id ? { ...current, ...changes } : current));
  }

  return (
    <div className="admin-page admin-page--wide">
      <div className="page-head">
        <div>
          <span className="page-eyebrow">Platform admin</span>
          <h1 className="page-title">Admin</h1>
          <p className="page-lede">Find an organization, then act on it or manage its members.</p>
        </div>
      </div>

      <nav className="admin-tabs" aria-label="Admin sections">
        <button
          type="button"
          className={`admin-tab ${tab === "orgs" ? "is-active" : ""}`}
          aria-pressed={tab === "orgs"}
          onClick={() => setTab("orgs")}
        >
          Organizations
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === "register" ? "is-active" : ""}`}
          aria-pressed={tab === "register"}
          onClick={() => setTab("register")}
        >
          Register an organization
        </button>
      </nav>

      {tab === "register" ? <FounderInvitePanel invites={founderInvites} /> : null}

      {tab === "orgs" ? (
      <>
      <section className="mt-(--space-6) flex flex-wrap items-center justify-between gap-(--space-6) border border-(--color-border) bg-(--color-surface-2) px-(--space-6) py-(--space-5)">
        <div className="min-w-0">
          <span className="kicker">{isMimicking ? "Mimicking" : "Currently in"}</span>
          <p className="mt-(--space-1) font-(family-name:--font-display) text-(length:--text-md) font-bold text-(--color-text-primary)">
            {activeOrg?.name ?? "No organization"}
          </p>
          <p className="muted mt-(--space-2) max-w-[56ch]">
            {sessionHint(isMimicking, activeOrg, returnTargets.length)}
          </p>
        </div>
        <div className="flex flex-none flex-wrap gap-(--space-3)">
          {returnTargets.map((home) => (
            <button
              key={home.id}
              type="button"
              className="btn btn--outline"
              disabled={switching}
              onClick={() => startLeave(async () => { await switchOrgAction(home.id); })}
            >
              {leaving ? "Switching…" : `${isMimicking ? "Return to" : "Switch to"} ${home.name}`}
            </button>
          ))}
          {isMimicking && returnTargets.length === 0 ? (
            <button
              type="button"
              className="btn btn--outline"
              disabled={switching}
              onClick={() => startLeave(async () => { await exitOrgAction(); })}
            >
              {leaving ? "Leaving…" : "Leave this organization"}
            </button>
          ) : null}
        </div>
      </section>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      {!org ? (
        <>
          <form className="admin-search" onSubmit={runOrgSearch}>
            <input
              type="search"
              className="input"
              placeholder="Search organizations by name or slug"
              value={orgQuery}
              onChange={(e) => setOrgQuery(e.target.value)}
              aria-label="Search organizations"
              autoFocus
            />
            <button type="submit" className="btn btn--primary" disabled={orgsBusy || !orgQuery.trim()}>
              {orgsBusy ? "Searching…" : "Search"}
            </button>
          </form>

          {orgs === null ? (
            <p className="muted admin-search-hint">Search for an organization to get started.</p>
          ) : orgs.length === 0 ? (
            <p className="muted admin-search-hint">No organizations match that search.</p>
          ) : (
            <div className="admin-list">
              {orgs.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  className="role-row admin-org-row"
                  onClick={() => openOrg(row.id)}
                  disabled={orgBusy}
                >
                  <span className="role-main">
                    <span className="role-name">{row.name}</span>
                    <span className="muted">{row.slug}</span>
                  </span>
                  <span className="role-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <button type="button" className="profile-back admin-back" onClick={closeOrg}>
            ← Back to organization search
          </button>

          <section className="admin-org-card">
            <div>
              <span className="kicker">Organization</span>
              <h2 className="admin-title">{org.name}</h2>
              <p className="muted">
                {org.slug} · {org.memberCount} {org.memberCount === 1 ? "member" : "members"} · created{" "}
                {org.createdAt}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--primary"
              disabled={switching}
              // Async callback, so the transition actually tracks the call and
              // stays pending until it resolves. Deliberately not wrapped in
              // try/catch: switchOrgAction ends in redirect(), which rejects the
              // promise by design and must reach Next's redirect boundary.
              onClick={() => startMimic(async () => { await switchOrgAction(org.id); })}
            >
              {mimicking ? "Switching…" : "Mimic this org →"}
            </button>
          </section>

          <section className="admin-poc-section">
            <h2 className="admin-poc-heading">Members</h2>
            <form className="admin-search" onSubmit={runMemberSearch}>
              <input
                type="search"
                className="input"
                placeholder={`Search members of ${org.name} by name or email`}
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                aria-label={`Search members of ${org.name}`}
              />
              <button
                type="submit"
                className="btn btn--outline"
                disabled={membersBusy || !memberQuery.trim()}
              >
                {membersBusy ? "Searching…" : "Search"}
              </button>
            </form>

            {members === null ? (
              <p className="muted admin-search-hint">
                Search this organization&apos;s members by name or email.
              </p>
            ) : members.length === 0 ? (
              <p className="muted admin-search-hint">Nobody in {org.name} matches that search.</p>
            ) : (
              <div className="admin-list">
                {members.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className={`role-row admin-org-row ${row.id === selected?.id ? "is-selected" : ""}`}
                    onClick={() => {
                      setError(null);
                      setSelected(row);
                    }}
                    aria-pressed={row.id === selected?.id}
                  >
                    <span className="role-main">
                      <span className="role-name">{row.name}</span>
                      <span className="muted">{row.email}</span>
                    </span>
                    {row.isPlatformAdmin ? <span className="status-pill">Platform admin</span> : null}
                  </button>
                ))}
              </div>
            )}

            {selected ? (
              <MemberDetailPanel
                key={selected.id}
                member={selected}
                org={{ id: org.id, name: org.name }}
                viewerId={viewerId}
                onPatch={(changes) => patchMember(selected.id, changes)}
              />
            ) : null}
          </section>
        </>
      )}
      </>
      ) : null}
    </div>
  );
}

function sessionHint(
  isMimicking: boolean,
  activeOrg: { name: string } | null,
  returnCount: number,
): string {
  if (isMimicking) {
    return returnCount > 0
      ? "You're seeing this organization's data as one of its members would. Head back to your own when you're done."
      : "You're seeing this organization's data as one of its members would. You don't belong to any organization, so leaving drops you back here with no active org.";
  }
  if (activeOrg) return "This is your own organization — nothing is being mimicked.";
  return "You have no active organization. Mimic one below to browse its data.";
}
