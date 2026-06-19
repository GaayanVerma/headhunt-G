import {
  DIMENSIONS,
  type Dimension,
  type DimensionScores,
} from "@/lib/domain/evaluation";

export interface FilterParams {
  minScore?: number;
  dimension?: Dimension;
  dimensionMin?: number;
}

type RawParams = Record<string, string | string[] | undefined>;

function clampedNumber(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(0, Math.min(100, n));
}

/** Parse URL search params into a typed, bounds-checked filter. */
export function parseFilterParams(params: RawParams): FilterParams {
  const dimRaw = Array.isArray(params.dimension)
    ? params.dimension[0]
    : params.dimension;
  const dimension = DIMENSIONS.includes(dimRaw as Dimension)
    ? (dimRaw as Dimension)
    : undefined;

  return {
    minScore: clampedNumber(params.minScore),
    dimension,
    dimensionMin: clampedNumber(params.dimensionMin),
  };
}

export interface FilterableRow {
  overallScore: number;
  dimensionScores: DimensionScores;
}

/** Apply a filter to ranked rows; pure, so it is unit-tested directly. */
export function filterRanked<T extends FilterableRow>(
  rows: T[],
  filter: FilterParams,
): T[] {
  return rows.filter((row) => {
    if (filter.minScore != null && row.overallScore < filter.minScore) {
      return false;
    }
    if (
      filter.dimension &&
      filter.dimensionMin != null &&
      row.dimensionScores[filter.dimension] < filter.dimensionMin
    ) {
      return false;
    }
    return true;
  });
}
