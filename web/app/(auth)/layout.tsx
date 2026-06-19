import Link from "next/link";
import { Logomark } from "@/components/ui/Logomark";

export const dynamic = "force-dynamic";

/** Logged-out shell for sign-in / onboarding / invitations — centered, no app nav. */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main id="main" className="auth-main">
      <Link href="/" className="brand auth-brand" aria-label="HeadHunt home">
        <span className="brand-mark">
          <Logomark />
        </span>
        <span>
          Head<b>Hunt</b>
        </span>
      </Link>
      {children}
    </main>
  );
}
