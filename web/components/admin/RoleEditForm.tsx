"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateRoleAction } from "@/app/actions/admin/updateRole";
import type { RoleRow } from "@/lib/db/schema";

const toLines = (s: string): string[] => s.split("\n").map((x) => x.trim()).filter(Boolean);
const fromLines = (a: string[]): string => a.join("\n");

/** Admin edit form for every role field (text[] lists edited one-per-line). */
export function RoleEditForm({ role }: { role: RoleRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({
    title: role.title,
    rawJd: role.rawJd,
    seniority: role.seniority ?? "",
    location: role.location ?? "",
    minYearsExperience: role.minYearsExperience?.toString() ?? "",
    mustHaveSkills: fromLines(role.mustHaveSkills),
    niceToHaveSkills: fromLines(role.niceToHaveSkills),
    domains: fromLines(role.domains),
    responsibilities: fromLines(role.responsibilities),
  });

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const input = {
      title: form.title.trim(),
      rawJd: form.rawJd.trim(),
      seniority: form.seniority.trim() || null,
      location: form.location.trim() || null,
      minYearsExperience: form.minYearsExperience.trim() ? Number(form.minYearsExperience) : null,
      mustHaveSkills: toLines(form.mustHaveSkills),
      niceToHaveSkills: toLines(form.niceToHaveSkills),
      domains: toLines(form.domains),
      responsibilities: toLines(form.responsibilities),
    };
    startTransition(async () => {
      const res = await updateRoleAction(role.id, input);
      if (res.success) {
        setStatus({ ok: true, text: "Saved." });
        router.refresh();
      } else {
        setStatus({ ok: false, text: res.error });
      }
    });
  }

  return (
    <form className="admin-form" onSubmit={onSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="title">Title</label>
        <input id="title" className="input" value={form.title} onChange={set("title")} required />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="seniority">Seniority</label>
          <input id="seniority" className="input" value={form.seniority} onChange={set("seniority")} placeholder="e.g. senior" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="minYears">Min years experience</label>
          <input id="minYears" className="input" type="number" min={0} max={60} value={form.minYearsExperience} onChange={set("minYearsExperience")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="location">Location</label>
          <input id="location" className="input" value={form.location} onChange={set("location")} placeholder="e.g. Remote (US)" />
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="rawJd">Job description</label>
        <textarea id="rawJd" className="textarea" value={form.rawJd} onChange={set("rawJd")} required />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="must">Must-have skills <span className="admin-hint">one per line</span></label>
          <textarea id="must" className="textarea admin-list" value={form.mustHaveSkills} onChange={set("mustHaveSkills")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="nice">Nice-to-have skills <span className="admin-hint">one per line</span></label>
          <textarea id="nice" className="textarea admin-list" value={form.niceToHaveSkills} onChange={set("niceToHaveSkills")} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="domains">Domains <span className="admin-hint">one per line</span></label>
          <textarea id="domains" className="textarea admin-list" value={form.domains} onChange={set("domains")} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="resp">Responsibilities <span className="admin-hint">one per line</span></label>
          <textarea id="resp" className="textarea admin-list" value={form.responsibilities} onChange={set("responsibilities")} />
        </div>
      </div>

      <div className="admin-actions">
        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {status ? (
          <span className={`admin-status ${status.ok ? "is-ok" : "is-error"}`} role="status">
            {status.text}
          </span>
        ) : null}
      </div>
    </form>
  );
}
