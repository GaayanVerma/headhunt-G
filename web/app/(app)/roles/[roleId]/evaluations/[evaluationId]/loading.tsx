import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

export default function Loading() {
  return (
    <>
      <SkeletonBlock width="18rem" height="0.9rem" />
      <div className="page-head">
        <SkeletonBlock width="16rem" height="2.5rem" />
      </div>
      <div className="eval-grid">
        <SkeletonBlock height="13rem" radius="var(--radius-full)" width="13rem" />
        <div className="stack">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} height="2rem" />
          ))}
        </div>
      </div>
    </>
  );
}
