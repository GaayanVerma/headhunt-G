import type { SVGProps } from "react";

/**
 * HeadHunt logomark — the Appraiser's Loupe. A magnifier whose lens holds a
 * short score-arc, echoing the evaluation ring. Single-color (`currentColor`),
 * so callers tint it (the brand mark renders it in Lamplight Gold).
 */
export function Logomark({ size = "1.4em", ...rest }: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {/* lens */}
      <circle cx="10" cy="10" r="6.25" />
      {/* handle */}
      <path d="M14.6 14.6 20 20" />
      {/* inner score-arc — the evaluation ring, abbreviated */}
      <path d="M10 6.4a3.6 3.6 0 0 1 3.1 5.4" opacity="0.9" />
    </svg>
  );
}
