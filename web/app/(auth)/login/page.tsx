import { safeNextPath } from "@/lib/auth/safe-next";
import { redirectIfAuthenticated } from "@/lib/auth/redirect-if-authed";
import { env } from "@/lib/env";
import { LoginForm } from "./LoginForm";

// Per-request render so the session check reflects live auth state.
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Validates the session for real, so a stale cookie renders the form instead of looping. `?next=` is path-validated. */
export default async function LoginPage({ searchParams }: Props) {
  const next = safeNextPath((await searchParams).next, "/roles");
  await redirectIfAuthenticated(next);
  // Read server-side: the flag must never ship to the client as an env value.
  return <LoginForm next={next} publicSignupEnabled={env.PUBLIC_SIGNUP_ENABLED} />;
}
