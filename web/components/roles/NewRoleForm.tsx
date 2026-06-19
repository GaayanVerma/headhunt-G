"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { createRoleSchema } from "@/lib/validation/forms";

const JD_MAX = 50_000;

export function NewRoleForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [rawJd, setRawJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = createRoleSchema.safeParse({ title, rawJd });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/roles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as
        | { success: true; data: { roleId: string } }
        | { success: false; error: string };

      if (!res.ok || !json.success) {
        setError(json.success === false ? json.error : "Could not create role.");
        setBusy(false);
        return;
      }
      router.push(`/roles/${json.data.roleId}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="title">Role title</label>
        <input
          id="title"
          className="input"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Senior Backend Engineer"
          autoComplete="off"
        />
      </div>

      <div className="field">
        <label htmlFor="rawJd">Job description</label>
        <textarea
          id="rawJd"
          className="textarea"
          value={rawJd}
          maxLength={JD_MAX}
          onChange={(e) => setRawJd(e.target.value)}
          placeholder="Paste the full job description. Claude will extract the structured requirements."
        />
        <div className="field-foot">
          <span>Claude structures this into must-haves, domains, and seniority.</span>
          <span className="num">
            {rawJd.length.toLocaleString()} / {JD_MAX.toLocaleString()}
          </span>
        </div>
      </div>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Creating…
            </>
          ) : (
            <>
              <Icon name="plus" />
              Create role
            </>
          )}
        </button>
        {busy ? (
          <span className="muted" aria-live="polite">
            Structuring the description…
          </span>
        ) : null}
      </div>
    </form>
  );
}
