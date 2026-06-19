import type { CSSProperties } from "react";

interface SkeletonBlockProps {
  height?: string;
  width?: string;
  radius?: string;
}

/** Reusable shimmer skeleton primitive (shimmer disabled under reduced-motion). */
export function SkeletonBlock({
  height = "1.5rem",
  width = "100%",
  radius = "var(--radius-md)",
}: SkeletonBlockProps) {
  const style: CSSProperties = { height, width, borderRadius: radius };
  return <div className="skeleton" style={style} aria-hidden="true" />;
}
