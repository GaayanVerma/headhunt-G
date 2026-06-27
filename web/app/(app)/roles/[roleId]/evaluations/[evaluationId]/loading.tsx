import { SkeletonBlock } from "@/components/ui/SkeletonBlock";

export default function Loading() {
  return (
    <div className="profile">
      <SkeletonBlock width="10rem" height="0.85rem" />
      <div className="profile-grid">
        <div className="profile-rail">
          <SkeletonBlock width="8rem" height="0.85rem" />
        </div>
        <div className="profile-content">
          <SkeletonBlock width="14rem" height="0.85rem" />
          <div className="profile-snapshot">
            <SkeletonBlock width="180px" height="225px" />
            <div className="profile-snapshot-body">
              <SkeletonBlock width="18rem" height="2.75rem" />
              <div style={{ marginTop: "var(--space-4)" }}>
                <SkeletonBlock width="22rem" height="1rem" />
              </div>
              <div className="profile-facts">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonBlock key={i} height="2.5rem" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
