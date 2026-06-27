"use client";

import { authClient } from "@/lib/auth-client";

/** Log-out control — outlined button in the app header. */
export function SessionMenu() {
  const { data } = authClient.useSession();
  if (!data?.user) return null;

  return (
    <button
      type="button"
      className="btn btn--outline"
      onClick={async () => {
        await authClient.signOut();
        window.location.href = "/login";
      }}
    >
      Log out
    </button>
  );
}
