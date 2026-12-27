import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type SortDirection } from "../../sorting/types";

/** One field of the pivot whose values make a level of column groups. */
export interface PivotLevel {
  column: ColumnState;
  sort: SortDirection;
}

/** One column group before it has its value columns. */
export interface PivotGroup {
  key: string;
  title: string;
  /** What the group sorts by. */
  value: unknown;
  /** A row with this value, for the comparator of the app. */
  rowId: RowId;
  children: Array<PivotGroup>;
}

function compareValues(a: unknown, b: unknown): number {
  if (a == null || b == null) return Number(a != null) - Number(b != null);
  if (typeof a === "string" || typeof b === "string") {
    return String(a).localeCompare(String(b), undefined, { numeric: true });
  }
  return Number(a) - Number(b);
}

/** Sorts one level of groups by their values, and not by their titles. */
export function sortPivotGroups(
  groups: Array<PivotGroup>,
  { column, sort }: PivotLevel,
): void {
  const { field, sortComparator = compareValues } = column;
  const direction = sort === "desc" ? -1 : 1;
  groups.sort(
    (a, b) =>
      direction *
      sortComparator(
        a.value,
        b.value,
        { id: a.rowId, field },
        { id: b.rowId, field },
      ),
  );
}

/** Returns the text that names one value field under one group, to find its column. */
export function getPivotCellKey(
  path: ReadonlyArray<string>,
  valueField: string,
): string {
  return JSON.stringify([...path, valueField]);
}
