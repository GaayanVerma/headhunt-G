import type { ExternalSource } from "@/lib/domain/profile";

/**
 * The top-left "External Sources" rail (Figma sidebar). Sits in the left gutter
 * alongside the snapshot; hidden when no sources have been discovered.
 */
export function ProfileSidebar({ sources }: { sources: ExternalSource[] }) {
  if (sources.length === 0) return <aside className="profile-rail" aria-hidden="true" />;

  return (
    <aside className="profile-rail" aria-label="External sources">
      <span className="kicker">External Sources</span>
      <p className="profile-rail-lede">
        All discovered sources. Validate every claim independently.
      </p>
      <ul className="profile-rail-list">
        {sources.map((source) => (
          <li key={`${source.category}-${source.href}`}>
            <a href={source.href} target="_blank" rel="noreferrer" className="profile-rail-link">
              <span className="profile-rail-cat">{source.category}</span>
              <span className="profile-rail-label">
                {source.label} <span aria-hidden="true">↗</span>
              </span>
              {source.subtitle ? (
                <span className="profile-rail-sub">{source.subtitle}</span>
              ) : null}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
