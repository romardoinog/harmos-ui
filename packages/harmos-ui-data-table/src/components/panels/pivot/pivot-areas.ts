import { type PivotModel } from "../../../features/pivoting/types";

/** One of the three parts of a pivot table. */
export type PivotArea = keyof PivotModel;

/** The areas in the order of the panel. */
export const PIVOT_AREAS: ReadonlyArray<PivotArea> = [
  "rows",
  "columns",
  "values",
];

/**
 * The box around the fields of a list. Its corner is the one of the small buttons plus the
 * padding and the border around them, so both curves run parallel.
 */
export const FIELDS_BOX =
  "rounded-[calc(var(--radius-xl)+(0.25rem+var(--default-border-width))*var(--corner-scale,1))] border p-1";

/** The text of a list without fields. It is as high as one field, so the first one moves nothing. */
export const NO_FIELDS_TEXT =
  "flex min-h-8 items-center justify-center px-2 text-center text-muted pointer-coarse:min-h-11";

/** A field in an area. The area is null in the list of the fields that the pivot does not use. */
export interface PivotEntryId {
  area: PivotArea | null;
  field: string;
}

/**
 * Writes the place of a field as one text, for a drag. An empty field stands for the area itself.
 *
 * @example
 * toDropKey({ area: "rows", field: "region" }) // → "rows/region"
 */
export function toDropKey({ area, field }: PivotEntryId): string {
  return `${area ?? "list"}/${field}`;
}

/** Reads the text of `toDropKey`. */
export function fromDropKey(key: string): PivotEntryId {
  // The name of a field can also hold a slash.
  const end = key.indexOf("/");
  const start = key.slice(0, end);
  return {
    area: PIVOT_AREAS.find((area) => area === start) ?? null,
    field: key.slice(end + 1),
  };
}

function insertAt<Entry>(
  entries: ReadonlyArray<Entry>,
  entry: Entry,
  index: number,
): ReadonlyArray<Entry> {
  return [...entries.slice(0, index), entry, ...entries.slice(index)];
}

/**
 * Puts a field into an area, or takes it out of the pivot if the new area is null. The index
 * counts without the field itself. `aggFunc` is the function of a field that becomes a value.
 */
export function movePivotField(
  model: PivotModel,
  { area: from, field }: PivotEntryId,
  to: { area: PivotArea | null; index: number },
  aggFunc: string,
): PivotModel {
  function without<Entry extends { field: string }>(
    area: PivotArea,
    entries: ReadonlyArray<Entry>,
  ) {
    if (area !== from && area !== to.area) return entries;
    return entries.filter((entry) => entry.field !== field);
  }
  const next: PivotModel = {
    rows: without("rows", model.rows),
    columns: without("columns", model.columns),
    values: without("values", model.values),
  };
  if (to.area == null) return next;

  const isMoved = (entry: { field: string }) => entry.field === field;
  const old = from == null ? null : model[from].find(isMoved);
  const added = old?.hidden === true ? { field, hidden: true } : { field };
  // Inside of its area, a field keeps its sort and its function.
  if (to.area === "rows") {
    return { ...next, rows: insertAt(next.rows, added, to.index) };
  }
  if (to.area === "columns") {
    const entry = model.columns.find(isMoved) ?? added;
    return { ...next, columns: insertAt(next.columns, entry, to.index) };
  }
  const entry = model.values.find(isMoved) ?? { ...added, aggFunc };
  return { ...next, values: insertAt(next.values, entry, to.index) };
}
