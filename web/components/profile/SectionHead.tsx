import type { ReactNode } from "react";

/**
 * Numbered section header (Figma §01–§07): a small DM Mono index in the left
 * gutter + a Barlow Condensed uppercase title, with an optional sub-row
 * (lede / aside) below.
 */
export function SectionHead({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="profile-sec-head">
      <div className="profile-sec-titleline">
        <span className="profile-sec-num" aria-hidden="true">
          {number}
        </span>
        <h2 className="profile-sec-title">{title}</h2>
      </div>
      {children}
    </header>
  );
}
