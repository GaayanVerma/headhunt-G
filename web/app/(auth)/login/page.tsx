import { redirectIfAuthenticated } from "@/lib/auth/redirect-if-authed";
import { LoginForm } from "./LoginForm";

// Per-request render so the session check reflects live auth state.
export const dynamic = "force-dynamic";

/**
 * Server gate for /login. Logged-in users skip the form and go to the app — but
 * this validates the session for real (not just cookie presence), so a stale
 * cookie falls through and renders the form instead of looping back to /roles.
 */
export default async function LoginPage() {
  await redirectIfAuthenticated("/roles");
  return <LoginForm />;
}
