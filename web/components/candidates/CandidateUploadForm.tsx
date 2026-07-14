"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

export function CandidateUploadForm({ roleId }: { roleId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    const text = form.get("text");
    const hasFile = file instanceof File && file.size > 0;
    const hasText = typeof text === "string" && text.trim().length > 0;
    if (!hasFile && !hasText) {
      setError("Attach a PDF/JSON file or paste the candidate's profile text.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/roles/${roleId}/candidates`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as
        | { success: true; data: { candidateId: string } }
        | { success: false; error: string };

      if (!res.ok || !json.success) {
        setError(json.success === false ? json.error : "Upload failed.");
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
        <label htmlFor="file">LinkedIn PDF export or structured JSON</label>
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,.pdf,application/json,.json"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <div className="field-foot">
          <span>
            Use LinkedIn&apos;s &ldquo;Save to PDF&rdquo; export, or a candidate-profile JSON
            file. Max 5&nbsp;MB.
          </span>
          {fileName ? <span className="num">{fileName}</span> : null}
        </div>
      </div>

      <div className="field">
        <label htmlFor="text">…or paste profile text</label>
        <textarea
          id="text"
          name="text"
          className="textarea"
          placeholder="Paste the candidate's LinkedIn profile text if you don't have a PDF."
        />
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
              Evaluating…
            </>
          ) : (
            <>
              <Icon name="upload" />
              Upload and evaluate
            </>
          )}
        </button>
        {busy ? (
          <span className="muted" aria-live="polite">
            Reading the profile and scoring the match — this can take ~20&nbsp;seconds.
          </span>
        ) : null}
      </div>
    </form>
  );
}
