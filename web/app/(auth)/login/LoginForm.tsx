"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function LoginForm({
  next = "/roles",
  publicSignupEnabled = false,
}: {
  next?: string;
  /** Only true via the dev escape hatch; the endpoint is gated regardless. */
  publicSignupEnabled?: boolean;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSignup = publicSignupEnabled && mode === "signup";
  
  const canSubmit = email.trim() !== "" && password !== "" && (!isSignup || name.trim() !== "");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const res = isSignup
      ? await authClient.signUp.email({ email, password, name })
      : await authClient.signIn.email({ email, password });
    if (res.error) {
      setError(res.error.message ?? "Authentication failed.");
      setBusy(false);
      return;
    }
    // Hard navigation so the server re-renders with the new session cookie.
    window.location.href = next;
  }

  return (
    <div className="auth">
      <aside className="auth-hero">
        <Link href="/" className="brand auth-hero-brand" aria-label="HeadHunt Fidelity home">
          HeadHunt<span className="brand-suffix">Fidelity</span>
        </Link>
        <div className="auth-hero-mid">
          <span className="kicker">Founder-facing candidate intelligence</span>
          <h1 className="auth-display">Understand a candidate in 3 minutes.</h1>
          <p className="auth-lede">
            Beyond the resume — career trajectory, proof of work, and latent
            startup-readiness signals, each backed by evidence.
          </p>
        </div>
        <p className="auth-foot">© 2026 HeadHunt — headhuntdev.com</p>
      </aside>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="kicker">{isSignup ? "Get started" : "Welcome back"}</span>
          <h1 className="auth-title">{isSignup ? "Create account" : "Log in"}</h1>

          <form className="form auth-form" onSubmit={onSubmit}>
            {isSignup && (
              <div className="field">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Work email</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="you@startup.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                minLength={8}
              />
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="btn btn--primary auth-submit"
              disabled={busy || !canSubmit}
            >
              {busy ? "…" : isSignup ? "Create account" : "Log in"}
            </button>
          </form>

          {publicSignupEnabled ? (
            <p className="auth-alt">
              {isSignup ? "Have an account? " : "New to HeadHunt? "}
              <button
                type="button"
                className="auth-link"
                onClick={() => {
                  setMode(isSignup ? "signin" : "signup");
                  setError(null);
                }}
              >
                {isSignup ? "Sign in" : "Register"}
              </button>
            </p>
          ) : null}

          <Link href="/" className="auth-back meta">
            ← Back to site
          </Link>
        </div>
      </section>
    </div>
  );
}
