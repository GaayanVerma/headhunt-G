"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Temporary import path for extract's export_to_headhunt.py output — a
 * pre-structured {candidateProfile, evaluationResult, model, rawText}
 * payload that skips AI normalization/evaluation entirely (unlike
 * CandidateUploadForm, which posts to /api/roles/[roleId]/candidates and
 * runs its own LLM normalize+evaluate pass). Posts straight to
 * /api/roles/[roleId]/candidates/ingest. Will move somewhere else once the
 * extract bridge has a permanent home in the UI.
 */
export function CandidateJsonImportForm({ roleId }: { roleId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[] | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIssues(null);

    const form = new FormData(event.currentTarget);
    const file = form.get("jsonFile");
    const pasted = form.get("jsonText");
    const hasFile = file instanceof File && file.size > 0;
    const hasPasted = typeof pasted === "string" && pasted.trim().length > 0;
    if (!hasFile && !hasPasted) {
      setError("Attach the exported JSON file or paste it.");
      return;
    }

    setBusy(true);
    try {
      const raw = hasFile ? await (file as File).text() : (pasted as string);
      let body: unknown;
      try {
        body = JSON.parse(raw);
      } catch {
        setError("That file isn't valid JSON.");
        setBusy(false);
        return;
      }

      const res = await fetch(`/api/roles/${roleId}/candidates/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as
        | { success: true; data: { candidateId: string } }
        | { success: false; error: string; issues?: { path: (string | number)[]; message: string }[] };

      if (!res.ok || !json.success) {
        setError(json.success === false ? json.error : "Import failed.");
        if (json.success === false && json.issues) {
          setIssues(json.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`));
        }
        setBusy(false);
        return;
      }
      router.push(`/roles/${roleId}?added=1`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="jsonFile">Import JSON (extract export)</label>
        <input
          id="jsonFile"
          name="jsonFile"
          type="file"
          accept="application/json,.json"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <div className="field-foot">
          <span>Output of extract&apos;s samples/export_to_headhunt.py — skips AI normalization, uses the scores as-is.</span>
          {fileName ? <span className="num">{fileName}</span> : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="jsonText">…or paste the JSON</label>
        <textarea
          id="jsonText"
          name="jsonText"
          className="textarea"
          placeholder='{"candidateProfile": {...}, "evaluationResult": {...}, "model": "...", "rawText": "..."}'
        />
      </div>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      {issues ? (
        <ul className="field-error" role="alert">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : null}

      <div className="form-actions">
        <button type="submit" className="btn btn--ghost" disabled={busy}>
          {busy ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Importing…
            </>
          ) : (
            <>
              <Icon name="upload" />
              Import JSON
            </>
          )}
        </button>
      </div>
    </form>
  );
}
