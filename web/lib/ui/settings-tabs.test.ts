import { describe, expect, it } from "vitest";
import { activeHref, type SettingsTab } from "./settings-tabs";

const TABS: SettingsTab[] = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/organization", label: "Organization" },
  { href: "/settings/organization/members", label: "Team" },
];

describe("activeHref", () => {
  it("marks the exact match", () => {
    expect(activeHref("/settings/profile", TABS)).toBe("/settings/profile");
  });

  it("prefers the deepest match", () => {
    // /settings/organization is a prefix of the members route; only Team lights up.
    expect(activeHref("/settings/organization/members", TABS)).toBe(
      "/settings/organization/members",
    );
  });

  it("marks the parent when on the parent route", () => {
    expect(activeHref("/settings/organization", TABS)).toBe("/settings/organization");
  });

  it("matches a deeper child of a tab", () => {
    expect(activeHref("/settings/organization/members/anything", TABS)).toBe(
      "/settings/organization/members",
    );
  });

  it("does not match a sibling with a shared prefix", () => {
    expect(activeHref("/settings/organization-other", TABS)).toBeNull();
  });

  it("returns null off the settings routes", () => {
    expect(activeHref("/roles", TABS)).toBeNull();
  });

  it("returns null when no tabs are visible", () => {
    expect(activeHref("/settings/profile", [])).toBeNull();
  });
});
