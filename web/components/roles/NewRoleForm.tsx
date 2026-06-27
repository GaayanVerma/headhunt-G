"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const JD_MAX = 50_000;
type Tab = "url" | "pdf" | "text";

export function NewRoleForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [tab, setTab] = useState<Tab>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Add a role title.");
      return;
    }
    if (tab !== "text") {
      setError(
        "URL and PDF ingestion arrive with the evaluation engine — paste the description under Text Description to create a role now.",
      );
      return;
    }
    const rawJd = text.trim();
    if (!rawJd) {
      setError("Paste the job description.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/roles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          location: location.trim() || null,
          rawJd,
        }),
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
    <form className="create-form" onSubmit={onSubmit} noValidate>
      <div className="field-row">
        <div className="field">
          <label htmlFor="title">Role title</label>
          <input
            id="title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Senior Backend Engineer"
            maxLength={200}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="location">Location</label>
          <input
            id="location"
            className="input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Bengaluru / Remote"
            maxLength={120}
            autoComplete="off"
          />
        </div>
      </div>

      <div>
        <span className="field-label create-jd-label">Job description</span>
        <div className="tabs" role="tablist" aria-label="Job description source">
          {(
            [
              ["url", "Job URL"],
              ["pdf", "PDF Upload"],
              ["text", "Text Description"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              className={`tab ${tab === value ? "tab--active" : ""}`}
              onClick={() => {
                setTab(value);
                setError(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="create-jd">
          {tab === "url" && (
            <div className="field">
              <label htmlFor="url">Job posting URL</label>
              <input
                id="url"
                className="input"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://yourcompany.com/careers/backend-engineer"
              />
              <p className="meta create-note">
                Connects with the evaluation engine. Use Text Description to create a role today.
              </p>
            </div>
          )}
          {tab === "pdf" && (
            <div className="field">
              <label htmlFor="jd-pdf">Job description PDF</label>
              <input id="jd-pdf" className="input" type="file" accept="application/pdf,.pdf" disabled />
              <p className="meta create-note">
                PDF ingestion arrives with the evaluation engine. Use Text Description to create a role today.
              </p>
            </div>
          )}
          {tab === "text" && (
            <div className="field">
              <label htmlFor="jd-text">Paste the job description</label>
              <textarea
                id="jd-text"
                className="textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste the full job description. Claude extracts the structured requirements used to score every candidate."
                maxLength={JD_MAX}
              />
            </div>
          )}
        </div>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn--primary create-submit" disabled={busy}>
        {busy ? "Submitting…" : "Submit Role →"}
      </button>
    </form>
  );
}
