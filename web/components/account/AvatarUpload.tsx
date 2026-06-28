"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";

const ACCEPT = "image/jpeg,image/png,image/webp";
const AVATAR_PATH = "/api/account/avatar";

/** Uploads the signed-in user's avatar to the account avatar route (which sets
 *  user.image), with an immediate cache-busted preview. */
export function AvatarUpload({ name, image }: { name: string; image: string | null }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(image);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isInternal = src?.startsWith(AVATAR_PATH) ?? false;
  const previewSrc = src ? (isInternal ? `${src}?v=${version}` : src) : null;

  async function onPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch(AVATAR_PATH, { method: "POST", body: form });
      const json = (await res.json()) as
        | { success: true; data: { image: string } }
        | { success: false; error: string };
      if (!res.ok || !json.success) {
        setError(json.success === false ? json.error : "Upload failed.");
        return;
      }
      setSrc(json.data.image);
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
      <span className="field-label">Avatar</span>
      <div className="avatar-upload">
        <Avatar name={name} src={previewSrc} size={64} />
        <div className="avatar-upload-body">
          <input ref={inputRef} type="file" accept={ACCEPT} onChange={onPick} disabled={busy} aria-label="Upload avatar" />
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
        </div>
      </div>
    </div>
  );
}
