export const dynamic = "force-dynamic";

/** Logged-out shell — full-bleed; each auth page owns its own composition. */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <main id="main">{children}</main>;
}
