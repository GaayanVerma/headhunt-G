import Link from "next/link";

interface EmptyStateProps {
  mark?: string;
  title: string;
  body: string;
  actionHref?: string;
  actionLabel?: string;
}

/** Intentional empty state — typographic mark, not a stock "no data" icon. */
export function EmptyState({
  mark = "◆",
  title,
  body,
  actionHref,
  actionLabel,
}: EmptyStateProps) {
  return (
    <div className="empty">
      <span className="empty-mark" aria-hidden="true">
        {mark}
      </span>
      <h2>{title}</h2>
      <p>{body}</p>
      {actionHref && actionLabel ? (
        <Link className="btn btn--primary" href={actionHref}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
