import type { CSSProperties } from "react";
import Link from "next/link";

export interface RoleListItem {
  id: string;
  title: string;
  seniority: string | null;
  createdAt: string;
  candidateCount: number;
}

export function RolesList({ roles }: { roles: RoleListItem[] }) {
  return (
    <ul className="role-grid">
      {roles.map((role, i) => (
        <li
          className="role-card"
          key={role.id}
          style={{ ["--i" as string]: i } as CSSProperties}
        >
          <h2>
            <Link href={`/roles/${role.id}`}>{role.title}</Link>
          </h2>
          <div className="role-meta">
            {role.seniority ? <span className="chip">{role.seniority}</span> : null}
            <span>{role.createdAt}</span>
          </div>
          <div className="role-count">
            <span className="num">{role.candidateCount}</span>
            <span className="muted">
              candidate{role.candidateCount === 1 ? "" : "s"} evaluated
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
