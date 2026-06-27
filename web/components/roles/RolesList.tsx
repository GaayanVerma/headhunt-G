import Link from "next/link";

export interface RoleListItem {
  id: string;
  title: string;
  ready: boolean;
  description: string;
  seniority: string | null;
  createdAt: string;
  count: number;
  countLabel: string;
}

export function RolesList({ roles }: { roles: RoleListItem[] }) {
  return (
    <div className="roles-list">
      {roles.map((role, i) => (
        <Link key={role.id} href={`/roles/${role.id}`} className="role-row">
          <span className="role-index" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="role-main">
            <div className="role-titleline">
              <h2 className="role-name">{role.title}</h2>
              <span
                className={`status-pill ${role.ready ? "status-pill--ready" : "status-pill--evaluating"}`}
              >
                {role.ready ? "Shortlist ready" : "Evaluating"}
              </span>
            </div>
            {role.description ? <p className="role-desc">{role.description}</p> : null}
            <div className="role-meta">
              {role.seniority ? <span>{role.seniority}</span> : null}
              <span>Created {role.createdAt}</span>
            </div>
          </div>
          <div className="role-aside">
            <span className="role-count">
              <span className="role-count-num num">{role.count}</span>
              <span className="role-count-label">{role.countLabel}</span>
            </span>
            <span className="role-arrow" aria-hidden="true">
              →
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
