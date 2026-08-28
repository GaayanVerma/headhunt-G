# Access control & the platform-admin console

How authorization works in this app, and how the `/dev-admin` console is built on it.
Read this before touching anything under `lib/auth/`.

> Full history and rationale live in the (git-ignored) `docs/prd/` PRDs 0001 and 0002. This
> is the short version of what shipped.

---

## 1. The model in one paragraph

Call sites ask for a **permission**, never a role. A role is just a named list of permissions,
and one map is the single source of truth. Changing what a role can do is a one-line edit to
that map — no call site changes. Authentication and authorization happen in the **same cached
call**, so there is no window where a request is authenticated but its permissions are unknown.

## 2. Roles

| Role | Scope | Stored in | Who |
| --- | --- | --- | --- |
| `poc` | **Platform-wide** | `user.platform_role` | HeadHunt staff. Every permission, every org. Not a member of anything. |
| `owner` | Per-org | `member.role` | Customer admin. Manages job openings and their team. **Cannot edit candidates.** |
| `member` | Per-org | `member.role` | Customer teammate. Read-only. |

**`poc` is not a tenant role.** It lives on the user record, not on a membership, and is
deliberately absent from the Better Auth `organization({ roles })` config — so no invite or
role-update endpoint can ever assign it. The only way in is `user.platform_role`.

Candidates are HeadHunt's work product, which is why `CandidateCreate`/`CandidateUpdate` are
POC-only and customers get a read-only shortlist.

## 3. Permissions

`lib/auth/permissions.ts` — pure, zero imports, safe to import from client components.

```ts
export enum Permission {
  RoleRead = "role:read",  RoleCreate = "role:create",  RoleUpdate = "role:update",
  RoleDelete = "role:delete",  CandidateRead = "candidate:read",
  CandidateCreate = "candidate:create",  CandidateUpdate = "candidate:update",
  EvaluationCreate = "evaluation:create",  EvaluationDecide = "evaluation:decide",
  OrgUpdate = "org:update",  MemberInvite = "member:invite",
}

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [PlatformRole.Poc]: ALL_PERMISSIONS,          // by construction, never enumerated
  [OrgRole.Owner]:  [RoleRead, RoleCreate, RoleUpdate, RoleDelete,
                     CandidateRead, OrgUpdate, MemberInvite, EvaluationDecide],
  [OrgRole.Member]: [RoleRead, CandidateRead],
};
```

POC maps to `ALL_PERMISSIONS` **by construction** — a permission added next year is granted to
the platform admin automatically and can never be forgotten.

`normalizeOrgRole()` degrades any unknown stored role (including Better Auth's legacy `admin`)
to `member`. It never throws: one bad row must not 500 a page.

## 4. Request flow

```
request
   │
   ▼
proxy.ts ───────── cookie present? ── no ──▶ /login      (no DB at the edge)
   │ yes
   ▼
getViewer()        ◀── React cache(): one call, one DB read per request
   │
   ├─ 1. AUTHENTICATE  session valid?              no ──▶ /login
   ├─ 2. AUTHORIZE ─┬─ user.platform_role='poc'?  yes ──▶ Poc, ALL permissions
   │                └─ else look up member.role in the active org
   └─ 3. no active org?  ──▶ /dev-admin (POC) or /onboarding (everyone else)
   │
   ▼
{ userId, orgId, role, permissions, can() }
```

The POC check runs **before** the membership query — platform authority doesn't depend on a
tenant membership, and the query is skipped entirely for staff.

**Outsider rule:** no platform role **and** no membership row ⇒ **no permissions at all**. A
missing row is not the same as a bad one, so it must not degrade to `member`. This is what
stops a revoked POC from keeping access to an org they had been mimicking.

The edge proxy is never given role logic — roles live in the DB, and the proxy runs on every
request including prefetches.

## 5. The four gates

Pick by *where you are*, not by preference:

| Gate | Use in | On denial |
| --- | --- | --- |
| `requirePermission(p)` | Server Component pages **that fetch** | `forbidden()` → `app/forbidden.tsx` (403) |
| `authorize(p)` | Server Actions **and** Route Handlers | returns `{ ok: false, error }` — never throws |
| `<AccessGuard require={p}>` | Pure-shell pages, or a deep child with no viewer in scope | renders `fallback`, or 403 with `strict` |
| `requirePlatformAdmin()` | The POC console only | `forbidden()`; **no org needed** |

Three things that bite:

- **Route handlers must use `authorize()`, not `requirePermission()`.** The latter renders HTML
  via `forbidden()`, and every caller expects JSON.
- **`AccessGuard` gates rendering, not fetching.** Any `await` in the page body already ran. If
  the page fetches, use `requirePermission()` as line 1 instead.
- **A hidden button is not a control.** Every hidden affordance has a server gate behind it.

`requirePlatformAdmin()` deliberately does *not* call `getCurrentOrgId()` — the console is
where a POC without an active org lands, so calling something that redirects *to* it would loop.

## 6. Where gates live

- **Server actions** — `ingestRole`, `ingestCandidate`, `setDecision`, `admin/updateRole`,
  `admin/updateCandidate`
- **Route handlers** — `/api/roles`, `/api/roles/[roleId]/candidates(/ingest)`, `/api/evaluate`,
  `/api/candidates/[candidateId]/photo|resume`
- **Pages** — everything under `/roles`, `/admin/roles`, `/admin/candidates`, `/settings/organization`

The check goes **before** input validation and any DB call, so a denied caller can't tell a
validation error from a permission error and never touches the database.

## 7. The `/dev-admin` console (POC only)

Search-first drill-down. Nothing is listed until it's asked for, so an unqueried page issues
zero queries.

```
/dev-admin
  ┌ Mimicking · Acme Inc ─────────── [ Return to HeadHunt ] ┐   ← where you are now
  [search orgs by name or slug]
       │  select
       ▼
  org card (slug · member count · created)  [ Mimic this org → ]
  [search members — scoped to THIS org]
       │  select
       ▼
  [ Overview | Manage roles ]
    Overview:  name, email, joined, role in this org, platform badge
    Manage:    role in this org (Owner/Member) · grant/revoke platform admin
```

**Why org-first:** member search is `WHERE member.organization_id = $1 AND (name ILIKE … OR
email ILIKE …)`, so it never scans the whole `user` table. Forcing an org choice keeps the cost
proportional to one tenant.

**Fully client-driven.** The page is only the gate; a client component owns all state and calls
server actions for data. No navigation, no reload. State is intentionally *not* in the URL — a
refresh starts over. The one exception is **Mimic**, which really does navigate.

**Mimic** = `switchOrgAction`: writes `session.active_organization_id` directly (Better Auth's
`setActive` requires a membership, which a POC by definition lacks), then
`revalidatePath("/", "layout")` before redirecting — the org name lives in the *layout*, so a
page-level revalidate would leave a stale header.

**Getting back out.** Mimicry is one-way at the session level, so the console's top bar is the
way home. Because a POC's session can point at *any* org, "am I mimicking?" is answered by
**membership**, never by the session: `findUserOrganizations(userId)` lists the orgs the viewer
actually belongs to, and an active org missing from that list is one they stepped into. From
there:

- has a membership → **Return to `<their org>`**, which is just `switchOrgAction` pointed home;
- has none → **Leave this organization** → `exitOrgAction` nulls `active_organization_id`. Note
  this does *not* go home — there is no home — it goes nowhere, which is exactly the state
  `getCurrentOrgId()` redirects a POC to `/dev-admin` from, so they land back in the console.

That second branch is close to unreachable: the console can only grant `poc` to someone already
returned by `searchOrgMembers` (a `member INNER JOIN user`), so every POC promoted through the UI
has a membership. Only the bootstrap `UPDATE` can produce one without, and only for a user who
never finished onboarding. It stays because without it that user has no way out of a mimicked org.

Three rules the actions in `app/actions/admin/pocActions.ts` follow:

1. **Reads are server actions too, and every one re-gates.** An action is a callable endpoint
   no matter who invokes it; "the page already checked" is not a control.
2. **`requirePlatformAdmin()` sits outside every try/catch.** It denies by *throwing* — catching
   it would turn a 403 into a friendly error string.
3. **Actions return view-ready DTOs, not rows.** Roles are normalized and `platform_role` becomes
   a boolean before crossing to the client.

Guards worth knowing: a POC can't revoke their **own** platform admin (one-click lockout with no
way back), and the **last owner of an org can't be demoted** — nothing else in the product can
promote one back, so it would strip that tenant of invites, rename and role management.

## 8. File map

| File | Role |
| --- | --- |
| `lib/auth/permissions.ts` | Permission/role enums + the map + `can()`. Pure. |
| `lib/auth/role-resolution.ts` | `platformRoleFromUser`, `resolveRole`, `lookupMemberRole`. Exists so `session.ts` and `viewer.ts` share the rule without an import cycle. |
| `lib/auth/viewer.ts` | `getViewer`, `requirePermission`, `authorize`, `requirePlatformAdmin`. |
| `lib/auth/betterAuthRoles.ts` | Derives Better Auth's org statements *from* `ROLE_PERMISSIONS` so the two can't drift. |
| `components/auth/AccessGuard.tsx` | Component-level gate. |
| `app/actions/admin/pocActions.ts` | Console reads + role writes. |
| `components/admin/DevAdminConsole.tsx` | The console's client state machine. |
| `lib/repositories/organization.ts` | Org search, org detail, org-scoped member search, the viewer's own memberships, role write. |
| `app/actions/switchOrg.ts` | `switchOrgAction` (mimic / return home) and `exitOrgAction` (step out entirely). |

## 9. Sharp edges

- **`pgEnum` writes need an explicit cast.** We talk to Aurora over the **RDS Data API**, which
  binds every parameter with a declared type, so a string arrives as `text` and Postgres refuses
  the implicit `text → enum` assignment. Use
  ``sql`${value}::${sql.identifier(myEnum.enumName)}` ``. Reads are unaffected, so the bug only
  shows up on write. `user.platform_role` is currently the only such column.
- **Deploy order matters.** `user.platform_role` is read on *every* authenticated request, so the
  migration must run against the database **before** the code that reads it ships.
- **Bootstrapping the first POC is a SQL step**, by design — nothing in the app can grant the
  first one, and the console that grants the rest is itself POC-gated:
  `UPDATE "user" SET platform_role = 'poc' WHERE email = '…';`
  Until that runs, nobody can create or edit candidates.
- **No audit trail** on platform-role changes yet. Known gap.
- **`meta/0008_snapshot.json` records `platform_role` as `text`**, predating the enum switch, so
  the next `drizzle-kit generate` will emit a `CREATE TYPE` that fails against a DB where the
  type already exists. Check generated migrations before running them.
