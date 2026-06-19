"use client";

import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const signOutStyle: CSSProperties = {
  background: "transparent",
  border: "none",
  color: "var(--color-text-secondary)",
  cursor: "pointer",
  padding: "var(--space-2) var(--space-3)",
  fontSize: "var(--text-sm)",
  fontFamily: "inherit",
};

export function SessionMenu() {
  const router = useRouter();
  const { data } = authClient.useSession();
  if (!data?.user) return null;

  return (
    <button
      type="button"
      style={signOutStyle}
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
