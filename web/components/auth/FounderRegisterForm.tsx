"use client";

import { useState, useTransition } from "react";
import { registerFounderAction } from "@/app/actions/auth/register";

/** Email is display-only; the action reads it from the invitation row. Lands on /onboarding with no org yet. */
export function FounderRegisterForm({
  token,
  email,
  name: initialName,
}: {
  token: string;
  email: string;
  name?: string;
}) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    // No try/catch: the action ends in redirect(), which rejects by design and must reach Next's boundary.
    startTransition(async () => {
      const result = await registerFounderAction(token, data);
      if (!result.success) setError(result.error);
    });
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="founder-email">Email</label>
        <input id="founder-email" className="input" value={email} readOnly disabled />
        <span className="field-foot">
          <span>This invitation is tied to this address.</span>
        </span>
      </div>
      <div className="field">
        <label htmlFor="founder-name">Your name</label>
        <input
          id="founder-name"
          name="name"
          className="input"
          defaultValue={initialName}
          autoComplete="name"
          required
          maxLength={120}
        />
      </div>
      <div className="field">
        <label htmlFor="founder-password">Password</label>
        <input
          id="founder-password"
          name="password"
          className="input"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <span className="field-foot">
          <span>At least 8 characters.</span>
        </span>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </div>
    </form>
  );
}
