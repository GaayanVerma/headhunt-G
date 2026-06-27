"use client";

import { useState } from "react";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0] ?? "";
  const b = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (a + b).toUpperCase() || "?";
}

/**
 * Candidate photo (4:5 portrait) with an initials fallback for candidates
 * without an available image or a broken URL — the design's non-photo fallback.
 */
export function ProfilePhoto({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div className="profile-photo">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- external candidate photos, no loader configured
        <img
          src={src}
          alt={`${name}, candidate photo`}
          width={180}
          height={225}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="profile-photo-initials" aria-hidden="true">
          {initials(name)}
        </span>
      )}
    </div>
  );
}
