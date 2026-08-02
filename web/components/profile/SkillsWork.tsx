import { CircleCheckBig } from "lucide-react";
import type {
  ProjectEntry,
  ResumeRef,
  SkillCategory
} from "@/lib/domain/profile";
import { cn, techKey } from "@/lib/utils";
import { SectionHead } from "./SectionHead";

function ProjectCard({ project }: { project: ProjectEntry }) {
  return (
    <article className="pcard">
      <div className="pcard-head">
        <h4 className="pcard-name">{project.name}</h4>
        {project.kind ? (
          <span className="pcard-kind">{project.kind}</span>
        ) : null}
      </div>
      <p className="pcard-summary">{project.summary}</p>
      {project.tech.length > 0 ? (
        <div className="pcard-tech">
          {project.tech.map((t) => (
            <span className="chip chip--mini" key={t}>
              {t}
            </span>
          ))}
        </div>
      ) : null}
      {project.href ? (
        <a
          className="pcard-link"
          href={project.href}
          target="_blank"
          rel="noreferrer"
        >
          View project ↗
        </a>
      ) : null}
    </article>
  );
}

/** Categorized skill chips, project cards, and the résumé viewer. */
export function SkillsWork({
  number,
  skillCategories,
  projects,
  resume
}: {
  number: string;
  skillCategories: SkillCategory[];
  projects: ProjectEntry[];
  resume?: ResumeRef;
}) {
  const hasSkills = skillCategories.length > 0;
  if (!hasSkills && projects.length === 0 && !resume) return null;

  /** Skills backed by a project's tech stack — marked with a green tick. */
  const provenTech = new Set(projects.flatMap((p) => p.tech).map(techKey));

  return (
    <section className="profile-section" aria-labelledby="skills-heading">
      <SectionHead number={number} title="Skills, Expertise & Work" />

      {hasSkills && (
        <div
          className={cn(
            "mb-6 mt-8 flex w-full py-2 px-3 items-center gap-6 rounded-[4px]",
            "chip meta"
          )}
        >
          <span className="uppercase font-medium text-black">key:</span>
          <div className="flex items-center gap-2">
            <CircleCheckBig
              className="chip-tick"
              size={14}
              aria-label="Used in a project"
            />
            <span className="uppercase">github verified</span>
          </div>
        </div>
      )}

      {hasSkills ? (
        <div className="profile-skills">
          {skillCategories.map((cat) => (
            <div className="skill-cat" key={cat.label}>
              <span className="skill-cat-label">{cat.label}</span>
              <div className="skill-chips">
                {cat.skills.map((skill) => {
                  const proven = provenTech.has(techKey(skill));

                  return (
                    <span className={"chip"} key={skill}>
                      {proven ? (
                        <CircleCheckBig
                          className="chip-tick"
                          size={14}
                          aria-label="Used in a project"
                        />
                      ) : null}
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {projects.length > 0 ? (
        <>
          <h3 className="profile-subhead">Projects</h3>
          <div className="profile-projects">
            {projects.map((p) => (
              <ProjectCard key={p.name} project={p} />
            ))}
          </div>
        </>
      ) : null}

      {resume ? (
        <>
          <h3 className="profile-subhead">Résumé</h3>
          <div className="resume-viewer">
            <span className="resume-file">{resume.filename}</span>
            <div className="resume-actions">
              {resume.href ? (
                <a
                  className="btn btn--outline btn--compact"
                  href={resume.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  Preview
                </a>
              ) : (
                <button
                  className="btn btn--outline btn--compact"
                  type="button"
                  disabled
                >
                  Preview
                </button>
              )}
              {resume.href ? (
                <a
                  className="btn btn--outline btn--compact"
                  href={resume.href}
                  download
                >
                  Download
                </a>
              ) : (
                <button
                  className="btn btn--outline btn--compact"
                  type="button"
                  disabled
                >
                  Download
                </button>
              )}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
