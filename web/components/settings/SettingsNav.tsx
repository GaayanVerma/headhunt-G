"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeHref, type SettingsTab } from "@/lib/ui/settings-tabs";

export function SettingsNav({ tabs }: { tabs: SettingsTab[] }) {
  const pathname = usePathname();
  const active = activeHref(pathname, tabs);

  return (
    <nav className="settings-nav" aria-label="Settings">
      {tabs.map((tab) => {
        const isActive = tab.href === active;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={isActive ? "is-active" : undefined}
            aria-current={isActive ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
