"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const ACCEPT = "image/jpeg,image/png,image/webp";
const INTERNAL_PREFIX = "/api/candidates/";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0] ?? "";
  const b = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (a + b).toUpperCase() || "?";
}

interface CandidatePhotoUploadProps {
  candidateId: string;
  name: string;
  /** Current `photo_url`: our internal route path, an external URL, or empty. */
  value: string;
  onValueChange: (next: string) => void;
}

/**
 * Admin photo control: uploads an image to S3 via the candidate photo route
 * (which sets `photo_url` to that route), with a paste-a-URL fallback. The
 * uploaded preview is cache-busted per upload since the route key is stable.
 */
export function CandidatePhotoUpload({
  candidateId,
  name,
  value,
  onValueChange,
}: CandidatePhotoUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const isInternal = value.startsWith(INTERNAL_PREFIX);
  const previewSrc = value ? (isInternal ? `${value}?v=${version}` : value) : null;
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(previewSrc) && !failed;

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch(`/api/candidates/${candidateId}/photo`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as
        | { success: true; data: { photoUrl: string } }
        | { success: false; error: string };
      if (!res.ok || !json.success) {
        setError(json.success === false ? json.error : "Upload failed.");
        return;
      }
      setFailed(false);
      onValueChange(json.data.photoUrl);
      setVersion((v) => v + 1);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="field">
      <span className="field-label">Photo</span>
      <div className="photo-upload">
        <div className="photo-upload-preview">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- candidate photo, no loader configured
            <img
              src={previewSrc ?? ""}
              alt={`${name} photo`}
              width={72}
              height={90}
              onError={() => setFailed(true)}
            />
          ) : (
            <span className="photo-upload-initials" aria-hidden="true">
              {initials(name)}
            </span>
          )}
        </div>
        <div className="photo-upload-body">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            onChange={onPick}
            disabled={busy}
            aria-label={showImage ? "Replace photo" : "Upload photo"}
          />
          <span className="field-foot">
            <span>JPEG, PNG, or WebP. Max 5&nbsp;MB.</span>
            {busy ? (
              <span className="muted" aria-live="polite">
                Uploading…
              </span>
            ) : null}
          </span>
          {error ? (
            <span className="admin-status is-error" role="alert">
              {error}
            </span>
          ) : null}
          <input
            className="input photo-upload-url"
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            placeholder="…or paste an image URL"
            aria-label="Image URL"
          />
        </div>
      </div>
    </div>
  );
}
