import type { Metadata } from "next";
import { Barlow_Condensed, DM_Mono, DM_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

// Display — heavy condensed gothic masthead, always uppercase.
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

// Body — neutral humanist sans.
const dmSans = DM_Sans({
  variable: "--font-dmsans",
  subsets: ["latin"],
  display: "swap",
});

// Labels / meta / status — typed field-report mono.
const dmMono = DM_Mono({
  variable: "--font-dmmono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HeadHunt Fidelity — candidate intelligence",
    template: "%s · HeadHunt Fidelity",
  },
  description:
    "Understand a candidate in three minutes. Founder-facing candidate intelligence — career trajectory, proof of work, and startup-readiness signals, each backed by evidence.",
};

// Per-request render so the nonce CSP can inject matching nonces. Cascades to
// every route group below.
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={cn(barlow.variable, dmSans.variable, dmMono.variable)}
    >
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
