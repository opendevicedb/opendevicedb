// Directory filters: which devices an option keeps, and the filter state in the URL.
// Pure functions, shared by scripts/directory.ts and device-filters.test.ts.
import type { IndexEntry } from "@opendevicedb/core/browser";

export const FILTER_KEYS = ["category", "status", "source", "install", "cloud"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
/** Selected values per filter: any of them may match (OR); every filter must match (AND). */
export type Filters = Record<FilterKey, string[]>;
export interface FilterGroup { key: FilterKey; multiple: boolean; options: string[] }

export const noFilters = (): Filters => ({ category: [], status: [], source: [], install: [], cloud: [] });

export function matchesOption(e: IndexEntry, key: FilterKey, value: string): boolean {
  switch (key) {
    case "category": return e.category === value;
    case "status": return e.status === value;
    case "source": return e.sources.includes(value);
    // "any": the record has an install route at all. "setup-only" also keeps devices needing no cloud.
    case "install": return value === "any" ? !!e.install : e.install === value;
    case "cloud": return e.cloud === "none" || (value === "setup-only" && e.cloud === "setup-only");
  }
}

/** Entries matching every active filter. */
export function filterEntries<T extends IndexEntry>(entries: T[], f: Filters): T[] {
  const keys = FILTER_KEYS.filter((k) => f[k].length);
  if (!keys.length) return entries;
  return entries.filter((e) => keys.every((k) => f[k].some((v) => matchesOption(e, k, v))));
}

/** Filters from the URL: known values only, no repeats, one value for single-choice filters. */
export function readFilters(params: URLSearchParams, groups: FilterGroup[]): Filters {
  const f = noFilters();
  for (const g of groups) {
    const known = new Set(g.options);
    const values = [...new Set(params.getAll(g.key))].filter((v) => known.has(v));
    f[g.key] = g.multiple ? values : values.slice(0, 1);
  }
  return f;
}

/** Writes the filters into `params` (repeated keys for several values), keeping everything else. */
export function writeFilters(params: URLSearchParams, f: Filters): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const k of FILTER_KEYS) {
    next.delete(k);
    for (const v of f[k]) next.append(k, v);
  }
  return next;
}
