"use client";

import { DIMENSIONS } from "@/lib/domain/evaluation";
import { useScoreFilter } from "@/hooks/useScoreFilter";

export function FilterBar({ total, shown }: { total: number; shown: number }) {
  const { params, setFilter } = useScoreFilter();

  return (
    <div className="filter-bar">
      <div className="field">
        <label htmlFor="minScore">Min overall</label>
        <input
          id="minScore"
          type="number"
          min={0}
          max={100}
          defaultValue={params.minScore ?? ""}
          onChange={(e) => setFilter("minScore", e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="dimension">Dimension</label>
        <select
          id="dimension"
          defaultValue={params.dimension ?? ""}
          onChange={(e) => setFilter("dimension", e.target.value)}
        >
          <option value="">Any</option>
          {DIMENSIONS.map((dimension) => (
            <option key={dimension} value={dimension}>
              {dimension}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="dimensionMin">Dimension min</label>
        <input
          id="dimensionMin"
          type="number"
          min={0}
          max={100}
          defaultValue={params.dimensionMin ?? ""}
          onChange={(e) => setFilter("dimensionMin", e.target.value)}
        />
      </div>
      <span className="filter-count">
        <span className="num">{shown}</span> of <span className="num">{total}</span> shown
      </span>
    </div>
  );
}
