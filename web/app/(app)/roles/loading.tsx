import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

export default function Loading() {
  return (
    <>
      <div className="page-head">
        <div className="stack">
          <SkeletonBlock width="8rem" height="0.9rem" />
          <SkeletonBlock width="14rem" height="2.5rem" />
        </div>
      </div>
      <div className="role-grid" aria-hidden="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} height="11rem" radius="var(--radius-lg)" />
        ))}
      </div>
    </>
  );
}
