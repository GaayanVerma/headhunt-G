"use client";

export type Row = Record<string, string | string[]>;

export type Option = string | { value: string; label: string };

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select" | "tags" | "lines" | "number";
  options?: readonly Option[];
  placeholder?: string;

  min?: number;
  max?: number;
}

const splitTags = (s: string): string[] =>
  s.split(",").map((x) => x.trim()).filter(Boolean);

const splitLines = (s: string): string[] => s.split("\n");

const optionValue = (o: Option): string => (typeof o === "string" ? o : o.value);
const optionLabel = (o: Option): string => (typeof o === "string" ? o : o.label);

/** A reusable add/edit/delete/reorder editor for a child collection of rows. */
export function CollectionEditor({
  title,
  items,
  fields,
  blank,
  onChange,
  maxItems,
  reorderable = true,
}: {
  title: string;
  items: Row[];
  fields: FieldDef[];
  blank: () => Row;
  onChange: (items: Row[]) => void;
  maxItems?: number;
  reorderable?: boolean;
}) {
  const setField = (i: number, key: string, value: string | string[]) =>
    onChange(items.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <section className="coll">
      <div className="coll-head">
        <h3 className="coll-title">{title}</h3>
        {maxItems === undefined || items.length < maxItems ? (
          <button type="button" className="btn btn--outline btn--compact" onClick={() => onChange([...items, blank()])}>
            + Add
          </button>
        ) : null}
      </div>
      {items.length === 0 ? <p className="coll-empty">None yet.</p> : null}
      {items.map((row, i) => (
        <div className="coll-card" key={i}>
          <div className="coll-card-head">
            <span className="coll-idx">{i + 1}</span>
            <div className="coll-card-actions">
              {reorderable ? (
                <>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">↓</button>
                </>
              ) : null}
              <button type="button" onClick={() => remove(i)} aria-label="Remove">✕</button>
            </div>
          </div>
          <div className="coll-fields">
            {fields.map((f) => {
              const id = `${title}-${i}-${f.key}`;
              const value = row[f.key];
              return (
                <div className="field" key={f.key}>
                  <label className="field-label" htmlFor={id}>{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea id={id} className="textarea admin-list" value={String(value ?? "")} onChange={(e) => setField(i, f.key, e.target.value)} placeholder={f.placeholder} />
                  ) : f.type === "select" ? (
                    <select id={id} className="input" value={String(value ?? "")} onChange={(e) => setField(i, f.key, e.target.value)}>
                      <option value="">(none)</option>
                      {(f.options ?? []).map((o) => (
                        <option key={optionValue(o)} value={optionValue(o)}>{optionLabel(o)}</option>
                      ))}
                    </select>
                  ) : f.type === "tags" ? (
                    <input id={id} className="input" value={(Array.isArray(value) ? value : []).join(", ")} onChange={(e) => setField(i, f.key, splitTags(e.target.value))} placeholder="comma, separated" />
                  ) : f.type === "lines" ? (
                    <textarea id={id} className="textarea admin-list" value={(Array.isArray(value) ? value : []).join("\n")} onChange={(e) => setField(i, f.key, splitLines(e.target.value))} placeholder={f.placeholder} />
                  ) : f.type === "number" ? (
                    <input id={id} className="input" type="number" min={f.min} max={f.max} value={String(value ?? "")} onChange={(e) => setField(i, f.key, e.target.value)} placeholder={f.placeholder} />
                  ) : (
                    <input id={id} className="input" value={String(value ?? "")} onChange={(e) => setField(i, f.key, e.target.value)} placeholder={f.placeholder} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
