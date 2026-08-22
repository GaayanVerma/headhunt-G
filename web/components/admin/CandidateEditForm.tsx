"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateCandidateAction } from "@/app/actions/admin/updateCandidate";
import { updateEvaluationReadinessAction } from "@/app/actions/admin/updateEvaluationReadiness";
import type { EvaluationReadinessRow } from "@/lib/db/schema";
import { JOURNEY_TAGS } from "@/lib/domain/profile";
import type { CandidateWithDetail } from "@/lib/repositories/candidate";
import type { CandidateEvaluationSummary } from "@/lib/repositories/evaluation";
import { CandidatePhotoUpload } from "./CandidatePhotoUpload";
import { CollectionEditor, type FieldDef, type Row } from "./CollectionEditor";
import {
  ReadinessFields,
  readinessStateFrom,
  toReadinessInput,
} from "./ReadinessFields";

const EXP_FIELDS: FieldDef[] = [
  { key: "title", label: "Title" },
  { key: "company", label: "Company" },
  { key: "startDate", label: "Start" },
  { key: "endDate", label: "End" },
  { key: "context", label: "Context", placeholder: "e.g. Series F" },
  { key: "tagKind", label: "Journey tag", type: "select", options: JOURNEY_TAGS },
  { key: "tagLabel", label: "Tag label" },
  { key: "note", label: "Note" },
  { key: "description", label: "Description", type: "textarea" },
];
const EDU_FIELDS: FieldDef[] = [
  { key: "school", label: "School" },
  { key: "degree", label: "Degree" },
  { key: "field", label: "Field" },
  { key: "year", label: "Year" },
];
const SKILL_FIELDS: FieldDef[] = [
  { key: "label", label: "Group label" },
  { key: "skills", label: "Skills", type: "tags" },
];
const PROJECT_FIELDS: FieldDef[] = [
  { key: "name", label: "Name" },
  { key: "kind", label: "Kind", placeholder: "e.g. GitHub" },
  { key: "summary", label: "Summary", type: "textarea" },
  { key: "tech", label: "Tech", type: "tags" },
  { key: "href", label: "Link" },
];
const SOURCE_FIELDS: FieldDef[] = [
  { key: "category", label: "Category" },
  { key: "label", label: "Label" },
  { key: "href", label: "URL" },
  { key: "subtitle", label: "Subtitle" },
];

const s = (v: string | null | undefined): string => v ?? "";
const nz = (v: string | string[] | undefined): string | null =>
  typeof v === "string" && v.trim() ? v.trim() : null;
const req = (v: string | string[] | undefined): string => (typeof v === "string" ? v.trim() : "");

/**
 * Admin edit of a candidate. One save writes two aggregates: the candidate
 * (scalars + child collections) and, when the candidate has been evaluated, the
 * readiness of the evaluation selected in §05. They are separate actions
 * because they are separate rows with separate permissions to grow into; the
 * form just runs both and reports a combined status.
 */
export function CandidateEditForm({
  detail,
  evaluations,
  evaluation,
  readiness,
}: {
  detail: CandidateWithDetail;
  evaluations: CandidateEvaluationSummary[];
  evaluation: CandidateEvaluationSummary | null;
  readiness: EvaluationReadinessRow[];
}) {
  const router = useRouter();
  const candidateId = detail.candidate.id;
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const c = detail.candidate;
  const [scalars, setScalars] = useState({
    name: s(c.name),
    headline: s(c.headline),
    location: s(c.location),
    photoUrl: s(c.photoUrl),
    totalYearsExperience: c.totalYearsExperience?.toString() ?? "",
    summary: s(c.summary),
    narrative: s(c.narrative),
  });
  const setScalar =
    (key: keyof typeof scalars) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setScalars((f) => ({ ...f, [key]: e.target.value }));

  const [experiences, setExperiences] = useState<Row[]>(
    detail.experiences.map((e) => ({
      title: e.title, company: s(e.company), startDate: s(e.startDate), endDate: s(e.endDate),
      context: s(e.context), tagKind: s(e.tagKind), tagLabel: s(e.tagLabel), note: s(e.note),
      description: s(e.description),
    })),
  );
  const [education, setEducation] = useState<Row[]>(
    detail.education.map((e) => ({ school: e.school, degree: s(e.degree), field: s(e.field), year: s(e.year) })),
  );
  const [skillGroups, setSkillGroups] = useState<Row[]>(
    detail.skillGroups.map((g) => ({ label: g.label, skills: g.skills })),
  );
  const [projects, setProjects] = useState<Row[]>(
    detail.projects.map((p) => ({ name: p.name, kind: s(p.kind), summary: p.summary, tech: p.tech, href: s(p.href) })),
  );
  const [externalSources, setExternalSources] = useState<Row[]>(
    detail.externalSources.map((x) => ({ category: x.category, label: x.label, href: x.href, subtitle: s(x.subtitle) })),
  );
  const savedReadiness = readinessStateFrom(readiness, evaluation);
  const [readinessState, setReadinessState] = useState(savedReadiness);

  // Picking another evaluation re-renders the page with its rows; reset only
  // the §05 slice so edits to the candidate itself survive the switch.
  const [loadedEvaluationId, setLoadedEvaluationId] = useState(evaluation?.id ?? null);
  if (loadedEvaluationId !== (evaluation?.id ?? null)) {
    setLoadedEvaluationId(evaluation?.id ?? null);
    setReadinessState(savedReadiness);
  }

  function switchEvaluation(nextId: string) {
    const dirty = JSON.stringify(readinessState) !== JSON.stringify(savedReadiness);
    if (dirty && !window.confirm("Discard unsaved readiness edits?")) return;
    router.push(`?evaluationId=${nextId}`);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const input = {
      scalars: {
        name: nz(scalars.name),
        headline: nz(scalars.headline),
        location: nz(scalars.location),
        photoUrl: nz(scalars.photoUrl),
        summary: nz(scalars.summary),
        narrative: nz(scalars.narrative),
        totalYearsExperience: scalars.totalYearsExperience.trim()
          ? Number(scalars.totalYearsExperience)
          : null,
      },
      collections: {
        experiences: experiences.map((r) => ({
          title: req(r.title), company: nz(r.company), startDate: nz(r.startDate), endDate: nz(r.endDate),
          description: nz(r.description), context: nz(r.context),
          tagKind: nz(r.tagKind) as (typeof JOURNEY_TAGS)[number] | null, tagLabel: nz(r.tagLabel), note: nz(r.note),
        })),
        education: education.map((r) => ({ school: req(r.school), degree: nz(r.degree), field: nz(r.field), year: nz(r.year) })),
        skillGroups: skillGroups.map((r) => ({ label: req(r.label), skills: Array.isArray(r.skills) ? r.skills : [] })),
        projects: projects.map((r) => ({
          name: req(r.name), kind: nz(r.kind), summary: req(r.summary),
          tech: Array.isArray(r.tech) ? r.tech : [], href: nz(r.href),
        })),
        externalSources: externalSources.map((r) => ({
          category: req(r.category), label: req(r.label), href: req(r.href), subtitle: nz(r.subtitle),
        })),
      },
    };
    startTransition(async () => {
      const res = await updateCandidateAction(candidateId, input);
      if (!res.success) {
        setStatus({ ok: false, text: res.error });
        return;
      }
      if (evaluation) {
        const readinessRes = await updateEvaluationReadinessAction(
          evaluation.id,
          toReadinessInput(readinessState),
        );
        if (!readinessRes.success) {
          setStatus({ ok: false, text: `Candidate saved. Readiness: ${readinessRes.error}` });
          router.refresh();
          return;
        }
      }
      setStatus({ ok: true, text: "Saved." });
      router.refresh();
    });
  }

  return (
    <form className="admin-form" onSubmit={onSubmit}>
      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="name">Name</label>
          <input id="name" className="input" value={scalars.name} onChange={setScalar("name")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="headline">Headline</label>
          <input id="headline" className="input" value={scalars.headline} onChange={setScalar("headline")} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="location">Location</label>
          <input id="location" className="input" value={scalars.location} onChange={setScalar("location")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="years">Total years experience</label>
          <input id="years" className="input" type="number" min={0} max={60} step="any" value={scalars.totalYearsExperience} onChange={setScalar("totalYearsExperience")} />
        </div>
      </div>
      <CandidatePhotoUpload
        candidateId={candidateId}
        name={scalars.name || "Candidate"}
        value={scalars.photoUrl}
        onValueChange={(next) => setScalars((f) => ({ ...f, photoUrl: next }))}
      />
      <div className="field">
        <label className="field-label" htmlFor="summary">Summary</label>
        <textarea id="summary" className="textarea admin-list" value={scalars.summary} onChange={setScalar("summary")} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="narrative">Narrative (§04)</label>
        <textarea id="narrative" className="textarea" value={scalars.narrative} onChange={setScalar("narrative")} />
      </div>

      <CollectionEditor title="Career journey (§02)" items={experiences} fields={EXP_FIELDS} onChange={setExperiences} blank={() => ({ title: "", company: "", startDate: "", endDate: "", context: "", tagKind: "", tagLabel: "", note: "", description: "" })} />
      <CollectionEditor title="Education (§01)" items={education} fields={EDU_FIELDS} onChange={setEducation} blank={() => ({ school: "", degree: "", field: "", year: "" })} />
      <CollectionEditor title="Skill groups (§03)" items={skillGroups} fields={SKILL_FIELDS} onChange={setSkillGroups} blank={() => ({ label: "", skills: [] })} />
      <CollectionEditor title="Projects (§03)" items={projects} fields={PROJECT_FIELDS} onChange={setProjects} blank={() => ({ name: "", kind: "", summary: "", tech: [], href: "" })} />
      <CollectionEditor title="External sources (§06)" items={externalSources} fields={SOURCE_FIELDS} onChange={setExternalSources} blank={() => ({ category: "", label: "", href: "", subtitle: "" })} />

      <ReadinessFields
        evaluations={evaluations}
        evaluation={evaluation}
        state={readinessState}
        onChange={setReadinessState}
        onSwitchEvaluation={switchEvaluation}
        disabled={pending}
      />

      <div className="admin-actions">
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {status ? (
          <span className={`admin-status ${status.ok ? "is-ok" : "is-error"}`} role="status">{status.text}</span>
        ) : null}
      </div>
    </form>
  );
}
