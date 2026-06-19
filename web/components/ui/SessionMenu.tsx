"use client";

import { Icon } from "@/components/ui/Icon";
import { authClient } from "@/lib/auth-client";

/** Sign-out control. Styled by the `.app-nav button` rule so it shares the
 *  navigation link vocabulary instead of carrying one-off inline styles. */
export function SessionMenu() {
  const { data } = authClient.useSession();
  if (!data?.user) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        window.location.href = "/login";
      }}
    >
      <Icon name="logout" />
      Sign out
    </button>
  );
}
