"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const card: CSSProperties = { maxWidth: "26rem", margin: "var(--space-8) auto" };

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const res =
      mode === "signup"
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });
    if (res.error) {
      setError(res.error.message ?? "Authentication failed.");
      setBusy(false);
      return;
    }
    // Hard navigation so the server re-renders with the new session cookie; a
    // soft router.push can render the stale pre-auth tree and bounce to /login.
    window.location.href = "/roles";
  }

  return (
    <div className="panel" style={card}>
      <span className="page-eyebrow">HeadHunt</span>
      <h1 className="page-title">
        {mode === "signup" ? "Create your account" : "Sign in"}
      </h1>
      <form className="form" onSubmit={onSubmit} style={{ marginTop: "var(--space-6)" }}>
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={8} />
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setMode(mode === "signup" ? "signin" : "signup");
              setError(null);
            }}
          >
            {mode === "signup" ? "I have an account" : "Create an account"}
          </button>
        </div>
      </form>
    </div>
  );
}
