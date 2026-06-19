import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { SessionMenu } from "@/components/ui/SessionMenu";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// Editorial display face — the "luxury" voice for titles and figures.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "HeadHunt — candidate evaluation", template: "%s · HeadHunt" },
  description:
    "Paste a role, add candidates, and let Claude score the match. A recruiter's decision-support desk.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable}`}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <header className="app-header">
          <Link href="/roles" className="brand" aria-label="HeadHunt home">
            <span className="brand-mark">◆</span>
            <span>
              Head<b>Hunt</b>
            </span>
          </Link>
          <nav className="app-nav" aria-label="Recruiter navigation">
            <Link href="/roles">Roles</Link>
            <Link href="/roles/new">New role</Link>
            <Link href="/settings/members">Team</Link>
            <SessionMenu />
          </nav>
        </header>
        <main id="main" className="app-main">
          {children}
        </main>
      </body>
    </html>
  );
}
