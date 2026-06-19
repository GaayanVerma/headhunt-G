import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

export default function Loading() {
  return (
    <>
      <SkeletonBlock width="16rem" height="0.9rem" />
      <div className="page-head">
        <SkeletonBlock width="20rem" height="2.5rem" />
      </div>
      <SkeletonBlock height="4rem" radius="var(--radius-md)" />
      <div className="stack" style={{ marginTop: "var(--space-5)" }} aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} height="3.5rem" />
        ))}
      </div>
    </>
  );
}
