import Link from "next/link";
import { Logomark } from "@/components/ui/Logomark";

interface EmptyStateProps {
  mark?: string;
  title: string;
  body: string;
  actionHref?: string;
  actionLabel?: string;
}

/** Intentional empty state — the brand loupe, not a stock "no data" icon. */
export function EmptyState({
  mark,
  title,
  body,
  actionHref,
  actionLabel,
}: EmptyStateProps) {
  return (
    <div className="empty">
      <span className="empty-mark" aria-hidden="true">
        {mark ?? <Logomark size="3.25rem" />}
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
