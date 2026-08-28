export interface SettingsTab {
  href: string;
  label: string;
}

/** Deepest matching href wins, so /settings/organization/members doesn't also light up Organization. */
export function activeHref(pathname: string, tabs: SettingsTab[]): string | null {
  const matches = tabs
    .filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
    .sort((a, b) => b.href.length - a.href.length);
  return matches[0]?.href ?? null;
}
