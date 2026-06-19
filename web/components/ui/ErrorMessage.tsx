"use client";

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

/** Typed error display with an optional retry. Callers pass a safe message;
 *  stack traces are never surfaced in production. */
export function ErrorMessage({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorMessageProps) {
  return (
    <div className="error-box" role="alert">
      <h2>{title}</h2>
      <p className="muted">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}
